import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TaskSchema } from './task.js';

test('TaskSchema accepts a valid kata', () => {
  const task = TaskSchema.parse({
    id: 'sql-group-by-007',
    skill: 'group-by',
    difficulty: 2,
    dataset: 'ecommerce',
    dialects: ['postgres', 'clickhouse'],
    title: 'Revenue per category in 2025',
    prompt: 'Return revenue per category.',
    theory_refs: ['group-by/having'],
    hints: ['Filter before aggregating'],
    solution: {
      postgres: 'SELECT 1',
      clickhouse: 'SELECT 1',
    },
    check: {
      mode: 'resultset',
      order_sensitive: false,
      float_epsilon: 0.01,
      hidden_variants: ['ecommerce_v2'],
    },
  });

  assert.equal(task.id, 'sql-group-by-007');
  assert.equal(task.kind, 'kata');
  assert.equal(task.check.match_column_names, true);
  assert.deepEqual(task.dialects, ['postgres', 'clickhouse']);
});
