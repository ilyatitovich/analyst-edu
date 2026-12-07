import { readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import {
  DialectSchema,
  TaskSchema,
  type Dialect,
  type Task,
} from '@analyst-edu/shared';
import { parse as parseYaml } from 'yaml';
import * as z from 'zod';
import { resolveMaybePath } from './path-utils.js';
import { resolveContentRoot } from './resolve-content-root.js';

const ContentSolutionSchema = z.partialRecord(DialectSchema, z.string());

/** On-disk YAML shape: prompt/solution may be relative file paths. */
const ContentTaskYamlSchema = z.object({
  id: z.string().min(1),
  skill: z.string().min(1),
  kind: z.enum(['kata', 'project']).default('kata'),
  difficulty: z.number().int().min(1).max(5),
  dataset: z.string().min(1),
  dialects: z.array(DialectSchema).min(1),
  title: z.string().min(1),
  prompt: z.string().min(1),
  theory_refs: z.array(z.string()).default([]),
  hints: z.array(z.string()).default([]),
  solution: ContentSolutionSchema.optional(),
  check: z.object({
    mode: z.enum(['resultset', 'scalar', 'rubric']),
    order_sensitive: z.boolean().default(false),
    float_epsilon: z.number().positive().default(0.01),
    match_column_names: z.boolean().default(true),
    hidden_variants: z.array(z.string()).default([]),
  }),
});

export interface LoadedContentTask {
  task: Task;
  sourcePath: string;
}

/** Load and resolve every SQL kata/project YAML under content/sql. */
export async function loadContentTasks(
  contentRoot?: string,
): Promise<LoadedContentTask[]> {
  const root = contentRoot ?? (await resolveContentRoot());
  const sqlRoot = join(root, 'sql');
  const yamlFiles = await collectYamlFiles(sqlRoot);
  const loaded: LoadedContentTask[] = [];

  for (const filePath of yamlFiles) {
    loaded.push(await loadTaskFile(filePath));
  }

  loaded.sort((a, b) => a.task.id.localeCompare(b.task.id));
  return loaded;
}

async function loadTaskFile(filePath: string): Promise<LoadedContentTask> {
  const rawText = await readFile(filePath, 'utf8');
  const raw = parseYaml(rawText);
  const parsed = ContentTaskYamlSchema.parse(raw);
  const baseDir = dirname(filePath);

  const prompt = await resolveMaybePath(baseDir, parsed.prompt);
  const solution: Partial<Record<Dialect, string>> = {};
  if (parsed.solution) {
    for (const [dialect, value] of Object.entries(parsed.solution) as [
      Dialect,
      string,
    ][]) {
      solution[dialect] = await resolveMaybePath(baseDir, value);
    }
  }

  const task = TaskSchema.parse({
    ...parsed,
    prompt,
    solution: Object.keys(solution).length > 0 ? solution : undefined,
  });

  return { task, sourcePath: filePath };
}

export async function collectYamlFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : undefined;
    if (code === 'ENOENT') {
      return out;
    }
    throw error;
  }

  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await collectYamlFiles(full)));
    } else if (entry.isFile() && /\.ya?ml$/i.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

export { resolveContentRoot };
