import * as z from 'zod';
import { CheckResultSchema } from './result.js';
import { CreateSubmissionSchema, SubmissionSchema } from './submission.js';

export const SubmitTaskRequestSchema = CreateSubmissionSchema;
export type SubmitTaskRequest = z.infer<typeof SubmitTaskRequestSchema>;

export const SubmitTaskResponseSchema = z.object({
  submission: SubmissionSchema,
  check: CheckResultSchema.extend({
    explanation: z.string().optional(),
    correct: z.array(z.string()).optional(),
  }),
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

export const TagCoverageSchema = z.object({
  tag: z.string(),
  solved: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
});
export type TagCoverage = z.infer<typeof TagCoverageSchema>;

export const UserProgressSchema = z.object({
  xp: z.number().int().nonnegative(),
  rank: z.string(),
  streakDays: z.number().int().nonnegative(),
  skills: z.array(SkillProgressSchema),
  solvedTaskIds: z.array(z.string()).default([]),
  taskStatuses: z.array(TaskStatusEntrySchema).default([]),
  continueTaskId: z.string().nullable().optional(),
  tagCoverage: z.array(TagCoverageSchema).default([]),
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

export const MockAttemptSchema = z.object({
  id: z.string(),
  taskId: z.string(),
  title: z.string(),
  startedAt: z.string().datetime(),
  deadline: z.string().datetime(),
  finishedAt: z.string().datetime().nullable(),
  score: z.number().nullable(),
  durationMin: z.number().int().positive(),
  steps: z.array(
    z.object({
      slug: z.string(),
      title: z.string(),
      kind: z.string(),
      sourceTask: z.string(),
      passed: z.boolean().optional(),
    }),
  ),
  results: z
    .array(
      z.object({
        taskId: z.string(),
        passed: z.boolean(),
        tags: z.array(z.string()).default([]),
      }),
    )
    .optional(),
});
export type MockAttempt = z.infer<typeof MockAttemptSchema>;
