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

/** Browser-evaluated Python / Excel answer (value of expected_variable). */
export const CreateVariableSubmissionSchema = z.object({
  kind: z.enum(['python', 'excel']),
  taskId: z.string().min(1),
  answer: z.unknown(),
  code: z.string().max(100_000).optional(),
  attemptId: z.string().min(1).optional(),
});
export type CreateVariableSubmission = z.infer<
  typeof CreateVariableSubmissionSchema
>;

/**
 * Accepts a SQL submission (default when `kind` is omitted), a quiz answer,
 * or a browser-checked Python/Excel variable answer.
 */
export const CreateSubmissionSchema = z.union([
  CreateQuizSubmissionSchema,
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
