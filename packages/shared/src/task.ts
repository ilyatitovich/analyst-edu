import * as z from 'zod';

export const DialectSchema = z.enum(['postgres', 'clickhouse', 'mysql']);
export type Dialect = z.infer<typeof DialectSchema>;

export const CheckModeSchema = z.enum([
  'resultset',
  'scalar',
  'rubric',
  'choice',
  'variable',
  'function',
  'chart',
]);
export type CheckMode = z.infer<typeof CheckModeSchema>;

export const TaskRuntimeSchema = z.enum(['sql', 'python', 'excel']);
export type TaskRuntime = z.infer<typeof TaskRuntimeSchema>;

export const SolutionKeySchema = z.enum([
  'postgres',
  'clickhouse',
  'mysql',
  'python',
  'excel',
]);
export type SolutionKey = z.infer<typeof SolutionKeySchema>;

export const TaskCheckSchema = z.object({
  mode: CheckModeSchema,
  order_sensitive: z.boolean().default(false),
  float_epsilon: z.number().positive().default(0.01),
  /** When true (default), expected column aliases must match the learner's. */
  match_column_names: z.boolean().default(true),
  hidden_variants: z.array(z.string()).default([]),
  /** Python/Excel: name of the variable or cell range that holds the answer. */
  expected_variable: z.string().min(1).optional(),
  /** Pure-Python function mode: name of the function under test. */
  expected_function: z.string().min(1).optional(),
});
export type TaskCheck = z.infer<typeof TaskCheckSchema>;

/** Postgres ephemeral write sandbox for DDL/DML practice (default: readonly). */
export const TaskSandboxSchema = z.object({
  mode: z.enum(['readonly', 'writable']).default('readonly'),
  dialect: DialectSchema.default('postgres'),
});
export type TaskSandbox = z.infer<typeof TaskSandboxSchema>;

export const TaskKindSchema = z.enum([
  'kata',
  'project',
  'quiz',
  'mock',
  'notebook',
]);
export type TaskKind = z.infer<typeof TaskKindSchema>;

export const QuizOptionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
});
export type QuizOption = z.infer<typeof QuizOptionSchema>;

export const QuizSchema = z.object({
  type: z.enum(['single', 'multiple']),
  options: z.array(QuizOptionSchema).min(2),
  correct: z.array(z.string().min(1)).min(1),
  explanation: z.string().min(1),
});
export type Quiz = z.infer<typeof QuizSchema>;

/** Public quiz payload: options without answers. */
export const PublicQuizSchema = z.object({
  type: z.enum(['single', 'multiple']),
  options: z.array(QuizOptionSchema).min(2),
});
export type PublicQuiz = z.infer<typeof PublicQuizSchema>;

export const MockConfigSchema = z.object({
  duration_min: z.number().int().positive(),
  tasks: z.array(z.string().min(1)).min(1),
});
export type MockConfig = z.infer<typeof MockConfigSchema>;

/** Normalized chart description used for grading. */
export const ChartSpecSchema = z.object({
  mark: z.string().min(1),
  /** Acceptable marks if the learner picks an equivalent (e.g. bar vs column). */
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
  /** When true, also compare the underlying data rows (SQL chart tasks). */
  check_data: z.boolean().default(false),
});
export type ChartSpec = z.infer<typeof ChartSpecSchema>;

export const FunctionTestCaseSchema = z.object({
  id: z.string().min(1),
  input: z.unknown(),
  /** Expected output is server-only; omitted from public payloads. */
  expected: z.unknown().optional(),
});
export type FunctionTestCase = z.infer<typeof FunctionTestCaseSchema>;

export const FunctionTestsSchema = z.object({
  cases: z.array(FunctionTestCaseSchema).min(1),
});
export type FunctionTests = z.infer<typeof FunctionTestsSchema>;

/** Per-variant expected answers for Python/Excel variable checks. */
export const AnswersByVariantSchema = z.record(z.string(), z.unknown());
export type AnswersByVariant = z.infer<typeof AnswersByVariantSchema>;

const TaskObjectSchema = z.object({
  id: z.string().min(1),
  skill: z.string().min(1),
  kind: TaskKindSchema.default('kata'),
  runtime: TaskRuntimeSchema.default('sql'),
  difficulty: z.number().int().min(1).max(5),
  dataset: z.string().min(1).optional(),
  dialects: z.array(DialectSchema).default([]),
  title: z.string().min(1),
  prompt: z.string().min(1),
  theory_refs: z.array(z.string()).default([]),
  hints: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  roles: z.array(z.string()).default([]),
  competencies: z.array(z.string()).default([]),
  solution: z.partialRecord(SolutionKeySchema, z.string()).optional(),
  /**
   * Expected answer for variable/excel checks.
   * Prefer `{ default, <variant> }` for cheat-resistant grading; a bare value
   * is treated as `{ default: value }`.
   */
  answer: z.unknown().optional(),
  quiz: QuizSchema.optional(),
  mock: MockConfigSchema.optional(),
  chart: ChartSpecSchema.optional(),
  tests: FunctionTestsSchema.optional(),
  /** Starter notebook cells JSON for kind=notebook. */
  notebook: z.unknown().optional(),
  /** Optional write-sandbox config (DDL/DML katas). */
  sandbox: TaskSandboxSchema.optional(),
  /** Optional seed SQL applied before each writable run/submit. */
  seed: z.string().optional(),
  /** SELECT run after the learner/reference script to grade writable katas. */
  assert: z.string().optional(),
  check: TaskCheckSchema,
});

function refineTask(
  task: z.infer<typeof TaskObjectSchema>,
  ctx: z.RefinementCtx,
): void {
  const writable = task.sandbox?.mode === 'writable';
  if (writable) {
    if (task.sandbox?.dialect && task.sandbox.dialect !== 'postgres') {
      ctx.addIssue({
        code: 'custom',
        message: 'writable sandbox supports postgres only',
        path: ['sandbox', 'dialect'],
      });
    }
    if (!task.assert) {
      ctx.addIssue({
        code: 'custom',
        message: 'writable tasks require an assert SELECT',
        path: ['assert'],
      });
    }
    if (!task.solution?.postgres) {
      ctx.addIssue({
        code: 'custom',
        message: 'writable tasks require a postgres solution script',
        path: ['solution'],
      });
    }
  }

  if (task.kind === 'quiz') {
    if (!task.quiz) {
      ctx.addIssue({
        code: 'custom',
        message: 'quiz tasks require a quiz block',
        path: ['quiz'],
      });
    }
    if (task.check.mode !== 'choice') {
      ctx.addIssue({
        code: 'custom',
        message: 'quiz tasks must use check.mode = choice',
        path: ['check', 'mode'],
      });
    }
    return;
  }

  if (task.kind === 'mock') {
    if (!task.mock) {
      ctx.addIssue({
        code: 'custom',
        message: 'mock tasks require a mock block',
        path: ['mock'],
      });
    }
    return;
  }

  if (task.kind === 'notebook') {
    if (task.check.mode !== 'variable' && task.check.mode !== 'rubric') {
      ctx.addIssue({
        code: 'custom',
        message: 'notebook tasks must use check.mode = variable or rubric',
        path: ['check', 'mode'],
      });
    }
    return;
  }

  if (task.check.mode === 'function') {
    if (!task.tests) {
      ctx.addIssue({
        code: 'custom',
        message: 'function checks require a tests block',
        path: ['tests'],
      });
    }
    if (!task.check.expected_function) {
      ctx.addIssue({
        code: 'custom',
        message: 'function checks require check.expected_function',
        path: ['check', 'expected_function'],
      });
    }
    return;
  }

  if (task.check.mode === 'chart') {
    if (!task.chart) {
      ctx.addIssue({
        code: 'custom',
        message: 'chart checks require a chart block',
        path: ['chart'],
      });
    }
    return;
  }

  if (task.runtime === 'python' || task.runtime === 'excel') {
    if (task.check.mode !== 'variable' && task.check.mode !== 'rubric') {
      ctx.addIssue({
        code: 'custom',
        message: `${task.runtime} tasks must use check.mode = variable or rubric`,
        path: ['check', 'mode'],
      });
    }
    if (task.check.mode === 'variable' && !task.check.expected_variable) {
      ctx.addIssue({
        code: 'custom',
        message: 'variable checks require check.expected_variable',
        path: ['check', 'expected_variable'],
      });
    }
    if (task.answer === undefined) {
      ctx.addIssue({
        code: 'custom',
        message: `${task.runtime} tasks require an answer`,
        path: ['answer'],
      });
    }
    return;
  }

  if (!task.dataset && !writable) {
    ctx.addIssue({
      code: 'custom',
      message: `${task.kind} tasks require a dataset`,
      path: ['dataset'],
    });
  }
  if (task.dialects.length < 1) {
    ctx.addIssue({
      code: 'custom',
      message: `${task.kind} tasks require at least one dialect`,
      path: ['dialects'],
    });
  }
}

export const TaskSchema = TaskObjectSchema.superRefine(refineTask);
export type Task = z.infer<typeof TaskSchema>;

/** Public task payload served to the client (solutions, answers, and quiz keys omitted). */
export const PublicTaskSchema = TaskObjectSchema.omit({
  solution: true,
  answer: true,
  seed: true,
  assert: true,
})
  .extend({
    quiz: PublicQuizSchema.optional(),
    tests: z
      .object({
        cases: z
          .array(
            z.object({
              id: z.string().min(1),
              input: z.unknown(),
            }),
          )
          .min(1),
      })
      .optional(),
  })
  .superRefine((task, ctx) => {
    if (task.kind === 'quiz') {
      if (!task.quiz) {
        ctx.addIssue({
          code: 'custom',
          message: 'quiz tasks require a quiz block',
          path: ['quiz'],
        });
      }
      if (task.check.mode !== 'choice') {
        ctx.addIssue({
          code: 'custom',
          message: 'quiz tasks must use check.mode = choice',
          path: ['check', 'mode'],
        });
      }
      return;
    }
    if (task.kind === 'mock') {
      if (!task.mock) {
        ctx.addIssue({
          code: 'custom',
          message: 'mock tasks require a mock block',
          path: ['mock'],
        });
      }
      return;
    }
    if (task.check.mode === 'function') {
      if (!task.tests) {
        ctx.addIssue({
          code: 'custom',
          message: 'function checks require a tests block',
          path: ['tests'],
        });
      }
      return;
    }
    if (task.check.mode === 'chart') {
      if (!task.chart) {
        ctx.addIssue({
          code: 'custom',
          message: 'chart checks require a chart block',
          path: ['chart'],
        });
      }
      return;
    }
    if (task.runtime === 'python' || task.runtime === 'excel') {
      if (task.check.mode !== 'variable' && task.check.mode !== 'rubric') {
        ctx.addIssue({
          code: 'custom',
          message: `${task.runtime} tasks must use check.mode = variable or rubric`,
          path: ['check', 'mode'],
        });
      }
      return;
    }
    if (task.kind === 'notebook') {
      return;
    }
    const writable = task.sandbox?.mode === 'writable';
    if (!task.dataset && !writable) {
      ctx.addIssue({
        code: 'custom',
        message: `${task.kind} tasks require a dataset`,
        path: ['dataset'],
      });
    }
    if (task.dialects.length < 1) {
      ctx.addIssue({
        code: 'custom',
        message: `${task.kind} tasks require at least one dialect`,
        path: ['dialects'],
      });
    }
  });
export type PublicTask = z.infer<typeof PublicTaskSchema>;

/** Strip answer fields from a full task for API responses. */
export function toPublicTask(task: Task): PublicTask {
  const {
    solution: _solution,
    answer: _answer,
    seed: _seed,
    assert: _assert,
    quiz,
    tests,
    ...rest
  } = task;
  const publicQuiz = quiz
    ? { type: quiz.type, options: quiz.options }
    : undefined;
  const publicTests = tests
    ? {
        cases: tests.cases.map(({ id, input }) => ({ id, input })),
      }
    : undefined;
  return PublicTaskSchema.parse({
    ...rest,
    quiz: publicQuiz,
    tests: publicTests,
  });
}

/** Normalize a bare answer or per-variant map into `{ default, ... }`. */
export function normalizeAnswersByVariant(
  answer: unknown,
): Record<string, unknown> {
  if (
    answer &&
    typeof answer === 'object' &&
    !Array.isArray(answer) &&
    'default' in (answer as object)
  ) {
    return answer as Record<string, unknown>;
  }
  return { default: answer };
}
