import * as z from 'zod';

export const DialectSchema = z.enum(['postgres', 'clickhouse', 'mysql']);
export type Dialect = z.infer<typeof DialectSchema>;

export const CheckModeSchema = z.enum([
  'resultset',
  'scalar',
  'rubric',
  'choice',
  'variable',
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
});
export type TaskCheck = z.infer<typeof TaskCheckSchema>;

export const TaskKindSchema = z.enum(['kata', 'project', 'quiz', 'mock']);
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
  solution: z.partialRecord(SolutionKeySchema, z.string()).optional(),
  /** Expected answer for variable/excel checks (JSON). */
  answer: z.unknown().optional(),
  quiz: QuizSchema.optional(),
  mock: MockConfigSchema.optional(),
  check: TaskCheckSchema,
});

function refineTask(
  task: z.infer<typeof TaskObjectSchema>,
  ctx: z.RefinementCtx,
): void {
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

  if (!task.dataset) {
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
})
  .extend({
    quiz: PublicQuizSchema.optional(),
  })
  .superRefine((task, ctx) => {
    // Re-run structural rules without requiring quiz.correct / answer on public shape.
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
    if (!task.dataset) {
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
  const { solution: _solution, answer: _answer, quiz, ...rest } = task;
  const publicQuiz = quiz
    ? { type: quiz.type, options: quiz.options }
    : undefined;
  return PublicTaskSchema.parse({ ...rest, quiz: publicQuiz });
}
