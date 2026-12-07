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

export const CreateSubmissionSchema = z.object({
  taskId: z.string().min(1),
  dialect: DialectSchema,
  sql: z.string().min(1).max(50_000),
});
export type CreateSubmission = z.infer<typeof CreateSubmissionSchema>;

export const SubmissionSchema = CreateSubmissionSchema.extend({
  id: z.string().min(1),
  userId: z.string().min(1),
  status: SubmissionStatusSchema,
  createdAt: z.string().datetime(),
  checkedAt: z.string().datetime().optional(),
  message: z.string().optional(),
});
export type Submission = z.infer<typeof SubmissionSchema>;
