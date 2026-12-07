import * as z from 'zod';
import { CheckResultSchema } from './result.js';
import { CreateSubmissionSchema, SubmissionSchema } from './submission.js';

export const SubmitTaskRequestSchema = CreateSubmissionSchema;
export type SubmitTaskRequest = z.infer<typeof SubmitTaskRequestSchema>;

export const SubmitTaskResponseSchema = z.object({
  submission: SubmissionSchema,
  check: CheckResultSchema,
  xpAwarded: z.number().int().nonnegative(),
  masteredSkill: z.boolean().default(false),
});
export type SubmitTaskResponse = z.infer<typeof SubmitTaskResponseSchema>;

export const SkillProgressSchema = z.object({
  skillSlug: z.string(),
  solvedKataCount: z.number().int().nonnegative(),
  solvedHardCount: z.number().int().nonnegative(),
  masteryKataCount: z.number().int().positive(),
  mastered: z.boolean(),
  locked: z.boolean(),
});
export type SkillProgress = z.infer<typeof SkillProgressSchema>;

export const KataStatusSchema = z.enum(['todo', 'attempted', 'solved']);
export type KataStatus = z.infer<typeof KataStatusSchema>;

export const TaskStatusEntrySchema = z.object({
  taskId: z.string(),
  status: z.enum(['attempted', 'solved']),
});
export type TaskStatusEntry = z.infer<typeof TaskStatusEntrySchema>;

export const UserProgressSchema = z.object({
  xp: z.number().int().nonnegative(),
  rank: z.string(),
  streakDays: z.number().int().nonnegative(),
  skills: z.array(SkillProgressSchema),
  solvedTaskIds: z.array(z.string()).default([]),
  taskStatuses: z.array(TaskStatusEntrySchema).default([]),
  continueTaskId: z.string().nullable().optional(),
});
export type UserProgress = z.infer<typeof UserProgressSchema>;

export const CommunitySolutionSchema = z.object({
  id: z.string(),
  dialect: z.string(),
  sql: z.string(),
  displayName: z.string(),
  createdAt: z.string().datetime(),
});
export type CommunitySolution = z.infer<typeof CommunitySolutionSchema>;
