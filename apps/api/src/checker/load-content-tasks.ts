import { readdir, readFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DialectSchema,
  TaskSchema,
  type Dialect,
  type Task,
} from '@analyst-edu/shared';
import { parse as parseYaml } from 'yaml';
import * as z from 'zod';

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
    hidden_variants: z.array(z.string()).default([]),
  }),
});

export interface LoadedContentTask {
  task: Task;
  sourcePath: string;
}

/**
 * Resolve the content/ directory. Prefers CONTENT_ROOT, then walks up from cwd
 * and from this file looking for content/sql.
 */
export async function resolveContentRoot(
  startDir = process.cwd(),
): Promise<string> {
  if (process.env.CONTENT_ROOT) {
    return resolve(process.env.CONTENT_ROOT);
  }

  const candidates = [
    startDir,
    join(startDir, '..'),
    join(startDir, '../..'),
    join(startDir, '../../..'),
    join(fileURLToPath(new URL('.', import.meta.url)), '../../../../'),
  ];

  for (const candidate of candidates) {
    const root = resolve(candidate, 'content');
    try {
      const entries = await readdir(root);
      if (entries.includes('sql') || entries.includes('metrics')) {
        return root;
      }
    } catch {
      // try next
    }
  }

  throw new Error(
    'Could not locate content/ directory. Set CONTENT_ROOT or run from the repo root.',
  );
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

async function resolveMaybePath(
  baseDir: string,
  value: string,
): Promise<string> {
  if (looksLikeRelativePath(value)) {
    const absolute = isAbsolute(value) ? value : join(baseDir, value);
    return (await readFile(absolute, 'utf8')).trim();
  }
  return value.trim();
}

function looksLikeRelativePath(value: string): boolean {
  if (value.includes('\n')) {
    return false;
  }
  return (
    value.startsWith('./') ||
    value.startsWith('../') ||
    /\.(md|sql|txt)$/i.test(value)
  );
}

async function collectYamlFiles(dir: string): Promise<string[]> {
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
