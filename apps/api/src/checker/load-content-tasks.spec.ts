import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadContentTasks } from './load-content-tasks.js';
import { rmSync } from 'node:fs';

describe('loadContentTasks', () => {
  let root: string | undefined;

  afterEach(() => {
    if (root) {
      rmSync(root, { recursive: true, force: true });
      root = undefined;
    }
  });

  it('resolves relative prompt and solution files', async () => {
    root = await mkdtemp(join(tmpdir(), 'analyst-edu-content-'));
    const taskDir = join(root, 'sql', 'select-where');
    await mkdir(taskDir, { recursive: true });
    await writeFile(join(taskDir, 'prompt.md'), 'Count the users.\n');
    await writeFile(join(taskDir, 'solution.pg.sql'), 'SELECT count(*) AS n FROM users;\n');
    await writeFile(join(taskDir, 'solution.ch.sql'), 'SELECT count() AS n FROM users;\n');
    await writeFile(
      join(taskDir, 'sql-select-where-001.yaml'),
      `
id: sql-select-where-001
skill: select-where
difficulty: 1
dataset: ecommerce
dialects: [postgres, clickhouse]
title: Count users
prompt: ./prompt.md
hints: []
solution:
  postgres: ./solution.pg.sql
  clickhouse: ./solution.ch.sql
check:
  mode: scalar
  order_sensitive: false
  float_epsilon: 0.01
  hidden_variants: [ecommerce_v2]
`.trimStart(),
    );

    const loaded = await loadContentTasks(root);
    expect(loaded).toHaveLength(1);
    expect(loaded[0]!.task.id).toBe('sql-select-where-001');
    expect(loaded[0]!.task.prompt).toBe('Count the users.');
    expect(loaded[0]!.task.check.match_column_names).toBe(true);
    expect(loaded[0]!.task.solution?.postgres).toContain('count(*)');
    expect(loaded[0]!.task.solution?.clickhouse).toContain('count()');
  });
});
