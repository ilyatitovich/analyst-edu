import { readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import {
  SolutionKeySchema,
  TaskRuntimeSchema,
  TaskSchema,
  type SolutionKey,
  type Task,
} from '@analyst-edu/shared';
import { parse as parseYaml } from 'yaml';
import * as z from 'zod';
import { resolveMaybePath } from './path-utils.js';
import { resolveContentRoot } from './resolve-content-root.js';

const ContentSolutionSchema = z.partialRecord(SolutionKeySchema, z.string());

const QuizOptionYamlSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
});

const QuizYamlSchema = z.object({
  type: z.enum(['single', 'multiple']),
  options: z.array(QuizOptionYamlSchema).min(2),
  correct: z.array(z.string().min(1)).min(1),
  explanation: z.string().min(1),
});

const MockYamlSchema = z.object({
  duration_min: z.number().int().positive(),
  tasks: z.array(z.string().min(1)).min(1),
});

const ChartYamlSchema = z.object({
  mark: z.string().min(1),
  mark_allowlist: z.array(z.string().min(1)).optional(),
  encodings: z
    .object({
      x: z
        .object({
          field: z.string().optional(),
          aggregate: z.string().optional(),
          type: z.string().optional(),
          sort: z.string().optional(),
        })
        .optional(),
      y: z
        .object({
          field: z.string().optional(),
          aggregate: z.string().optional(),
          type: z.string().optional(),
          sort: z.string().optional(),
        })
        .optional(),
      color: z
        .object({
          field: z.string().optional(),
          aggregate: z.string().optional(),
          type: z.string().optional(),
        })
        .optional(),
      facet: z
        .object({
          field: z.string().optional(),
          type: z.string().optional(),
        })
        .optional(),
    })
    .default({}),
  title: z.string().optional(),
  require_title: z.boolean().default(false),
  check_data: z.boolean().default(false),
});

const FunctionTestsYamlSchema = z.object({
  cases: z
    .array(
      z.object({
        id: z.string().min(1),
        input: z.unknown(),
        expected: z.unknown().optional(),
      }),
    )
    .min(1),
});

/** On-disk YAML shape: prompt/solution/explanation/answer may be relative paths. */
const ContentTaskYamlSchema = z.object({
  id: z.string().min(1),
  skill: z.string().min(1),
  kind: z
    .enum(['kata', 'project', 'quiz', 'mock', 'notebook'])
    .default('kata'),
  runtime: TaskRuntimeSchema.default('sql'),
  difficulty: z.number().int().min(1).max(5),
  dataset: z.string().min(1).optional(),
  dialects: z.array(z.enum(['postgres', 'clickhouse', 'mysql'])).default([]),
  title: z.string().min(1),
  prompt: z.string().min(1),
  theory_refs: z.array(z.string()).default([]),
  hints: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  roles: z.array(z.string()).default([]),
  competencies: z.array(z.string()).default([]),
  solution: ContentSolutionSchema.optional(),
  answer: z.unknown().optional(),
  quiz: QuizYamlSchema.optional(),
  mock: MockYamlSchema.optional(),
  chart: ChartYamlSchema.optional(),
  tests: FunctionTestsYamlSchema.optional(),
  notebook: z.unknown().optional(),
  sandbox: z
    .object({
      mode: z.enum(['readonly', 'writable']).default('readonly'),
      dialect: z.enum(['postgres', 'clickhouse', 'mysql']).default('postgres'),
    })
    .optional(),
  seed: z.string().optional(),
  assert: z.string().optional(),
  check: z.object({
    mode: z.enum([
      'resultset',
      'scalar',
      'rubric',
      'choice',
      'variable',
      'function',
      'chart',
    ]),
    order_sensitive: z.boolean().default(false),
    float_epsilon: z.number().positive().default(0.01),
    match_column_names: z.boolean().default(true),
    hidden_variants: z.array(z.string()).default([]),
    expected_variable: z.string().min(1).optional(),
    expected_function: z.string().min(1).optional(),
  }),
});

export interface LoadedContentTask {
  task: Task;
  sourcePath: string;
}

const CONTENT_TASK_DIRS = [
  'sql',
  'sql-interview',
  'python',
  'python-interview',
  'statistics',
  'ab-testing',
  'excel',
  'viz',
  'viz-interview',
  'roles',
  'domains',
] as const;

/** Load and resolve every kata/project/quiz/mock YAML under content/. */
export async function loadContentTasks(
  contentRoot?: string,
): Promise<LoadedContentTask[]> {
  const root = contentRoot ?? (await resolveContentRoot());
  const loaded: LoadedContentTask[] = [];

  for (const dir of CONTENT_TASK_DIRS) {
    const yamlFiles = await collectYamlFiles(join(root, dir));
    for (const filePath of yamlFiles) {
      loaded.push(await loadTaskFile(filePath));
    }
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
  const solution: Partial<Record<SolutionKey, string>> = {};
  if (parsed.solution) {
    for (const [key, value] of Object.entries(parsed.solution) as [
      SolutionKey,
      string,
    ][]) {
      solution[key] = await resolveMaybePath(baseDir, value);
    }
  }

  let answer = parsed.answer;
  if (typeof answer === 'string' && /\.(json|ya?ml)$/i.test(answer)) {
    const answerText = await resolveMaybePath(baseDir, answer);
    answer = /\.ya?ml$/i.test(answer)
      ? parseYaml(answerText)
      : JSON.parse(answerText);
  }

  let quiz = parsed.quiz;
  if (quiz) {
    const explanation = await resolveMaybePath(baseDir, quiz.explanation);
    quiz = { ...quiz, explanation };
  }

  let notebook = parsed.notebook;
  if (typeof notebook === 'string' && /\.json$/i.test(notebook)) {
    const notebookText = await resolveMaybePath(baseDir, notebook);
    notebook = JSON.parse(notebookText);
  }

  let tests = parsed.tests;
  if (typeof tests === 'string' && /\.(json|ya?ml)$/i.test(tests)) {
    const testsText = await resolveMaybePath(baseDir, tests);
    tests = /\.ya?ml$/i.test(tests)
      ? (parseYaml(testsText) as typeof tests)
      : (JSON.parse(testsText) as typeof tests);
  }

  const seed =
    parsed.seed !== undefined
      ? await resolveMaybePath(baseDir, parsed.seed)
      : undefined;
  const assertSql =
    parsed.assert !== undefined
      ? await resolveMaybePath(baseDir, parsed.assert)
      : undefined;

  const task = TaskSchema.parse({
    ...parsed,
    prompt,
    quiz,
    answer,
    notebook,
    tests,
    seed,
    assert: assertSql,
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
      // Skip theory-only / track metadata YAML that are not task folders.
      if (entry.name === 'tracks.yaml') continue;
      out.push(full);
    }
  }
  return out;
}
