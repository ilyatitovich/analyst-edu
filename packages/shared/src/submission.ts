import * as z from 'zod';
import { DialectSchema } from './task.js';

export const SubmissionStatusSchema = z.enum([
  'queued',
  'running',
  'passed',
  'failed',
  'error',
]);
export type SubmissionStatus = z.infer<typeof SubmissionStatusSchema>;

export const CreateSqlSubmissionSchema = z.object({
  kind: z.literal('sql').optional().default('sql'),
  taskId: z.string().min(1),
  dialect: DialectSchema,
  sql: z.string().min(1).max(50_000),
  attemptId: z.string().min(1).optional(),
});
export type CreateSqlSubmission = z.infer<typeof CreateSqlSubmissionSchema>;

export const CreateQuizSubmissionSchema = z.object({
  kind: z.literal('quiz'),
  taskId: z.string().min(1),
  selected: z.array(z.string().min(1)).min(1),
  attemptId: z.string().min(1).optional(),
});
export type CreateQuizSubmission = z.infer<typeof CreateQuizSubmissionSchema>;

/**
 * Browser-evaluated Python / Excel answer.
 * Prefer `answers` with per-variant values; bare `answer` is treated as default.
 */
export const CreateVariableSubmissionSchema = z.object({
  kind: z.enum(['python', 'excel']),
  taskId: z.string().min(1),
  answer: z.unknown().optional(),
  answers: z.record(z.string(), z.unknown()).optional(),
  code: z.string().max(100_000).optional(),
  attemptId: z.string().min(1).optional(),
});
export type CreateVariableSubmission = z.infer<
  typeof CreateVariableSubmissionSchema
>;

export const CreateFunctionSubmissionSchema = z.object({
  kind: z.literal('function'),
  taskId: z.string().min(1),
  /** Map of test case id -> returned value. */
  results: z.record(z.string(), z.unknown()),
  code: z.string().max(100_000).optional(),
  attemptId: z.string().min(1).optional(),
});
export type CreateFunctionSubmission = z.infer<
  typeof CreateFunctionSubmissionSchema
>;

export const CreateChartSubmissionSchema = z.object({
  kind: z.literal('chart'),
  taskId: z.string().min(1),
  /** Normalized chart description from ChartBuilder or edu.chart(). */
  chart: z.unknown(),
  /** Optional SQL result rows when check_data is true. */
  data: z.unknown().optional(),
  dialect: DialectSchema.optional(),
  sql: z.string().max(50_000).optional(),
  code: z.string().max(100_000).optional(),
  attemptId: z.string().min(1).optional(),
});
export type CreateChartSubmission = z.infer<typeof CreateChartSubmissionSchema>;

/**
 * Accepts a SQL submission (default when `kind` is omitted), a quiz answer,
 * a browser-checked Python/Excel variable answer, a function test result,
 * or a chart submission.
 */
export const CreateSubmissionSchema = z.union([
  CreateQuizSubmissionSchema,
  CreateFunctionSubmissionSchema,
  CreateChartSubmissionSchema,
  CreateVariableSubmissionSchema,
  CreateSqlSubmissionSchema,
]);
export type CreateSubmission = z.infer<typeof CreateSubmissionSchema>;

export const SubmissionSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  taskId: z.string().min(1),
  dialect: DialectSchema.optional(),
  sql: z.string().optional(),
  selected: z.array(z.string()).optional(),
  status: SubmissionStatusSchema,
  createdAt: z.string().datetime(),
  checkedAt: z.string().datetime().optional(),
  message: z.string().optional(),
});
export type Submission = z.infer<typeof SubmissionSchema>;
