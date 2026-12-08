import * as z from 'zod';
import { PortfolioArtifactSchema } from './paths.js';
import { TagCoverageSchema } from './progress.js';

/** 3–30 chars: starts/ends alphanumeric, middle may include hyphens. */
export const UsernameSchema = z
  .string()
  .min(3)
  .max(30)
  .regex(
    /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/,
    'Username must be 3–30 lowercase letters, digits, or hyphens',
  );
export type Username = z.infer<typeof UsernameSchema>;

export const UpdateProfileRequestSchema = z
  .object({
    username: UsernameSchema.optional(),
    isProfilePublic: z.boolean().optional(),
  })
  .refine(
    (value) =>
      value.username !== undefined || value.isProfilePublic !== undefined,
    { message: 'At least one field is required' },
  );
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;

export const DifficultyBucketSchema = z.enum(['easy', 'medium', 'hard']);
export type DifficultyBucket = z.infer<typeof DifficultyBucketSchema>;

export const ProfileLanguageKeySchema = z.enum([
  'postgres',
  'clickhouse',
  'mysql',
  'python',
  'excel',
  'chart',
]);
export type ProfileLanguageKey = z.infer<typeof ProfileLanguageKeySchema>;

export const ProfileRankSchema = z.object({
  name: z.string(),
  xp: z.number().int().nonnegative(),
  currentMinXp: z.number().int().nonnegative(),
  nextName: z.string().nullable(),
  nextMinXp: z.number().int().nonnegative().nullable(),
});
export type ProfileRank = z.infer<typeof ProfileRankSchema>;

export const ProfileStreakSchema = z.object({
  current: z.number().int().nonnegative(),
  longest: z.number().int().nonnegative(),
});
export type ProfileStreak = z.infer<typeof ProfileStreakSchema>;

export const SolvedByDifficultySchema = z.object({
  bucket: DifficultyBucketSchema,
  solved: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
});
export type SolvedByDifficulty = z.infer<typeof SolvedByDifficultySchema>;

export const SolvedByKindSchema = z.object({
  kind: z.string(),
  solved: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
});
export type SolvedByKind = z.infer<typeof SolvedByKindSchema>;

export const ProfileLanguageSchema = z.object({
  key: ProfileLanguageKeySchema,
  solved: z.number().int().nonnegative(),
});
export type ProfileLanguage = z.infer<typeof ProfileLanguageSchema>;

export const ProfileSkillSchema = z.object({
  skillSlug: z.string(),
  title: z.string(),
  trackSlug: z.string(),
  solvedKataCount: z.number().int().nonnegative(),
  masteryKataCount: z.number().int().positive(),
  mastered: z.boolean(),
  masteredAt: z.string().datetime().nullable(),
});
export type ProfileSkill = z.infer<typeof ProfileSkillSchema>;

export const ActivityDaySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  count: z.number().int().nonnegative(),
});
export type ActivityDay = z.infer<typeof ActivityDaySchema>;

export const ProfileActivitySchema = z.object({
  days: z.array(ActivityDaySchema),
  activeDays: z.number().int().nonnegative(),
  totalSubmissions: z.number().int().nonnegative(),
});
export type ProfileActivity = z.infer<typeof ProfileActivitySchema>;

export const RecentSolveSchema = z.object({
  taskId: z.string(),
  title: z.string(),
  kind: z.string(),
  difficulty: z.number().int(),
  solvedAt: z.string().datetime(),
});
export type RecentSolve = z.infer<typeof RecentSolveSchema>;

export const UserProfileSchema = z.object({
  user: z.object({
    username: z.string(),
    displayName: z.string(),
    avatarUrl: z.string().nullable(),
    memberSince: z.string().datetime(),
    isOwner: z.boolean(),
    isProfilePublic: z.boolean(),
  }),
  rank: ProfileRankSchema,
  streak: ProfileStreakSchema,
  solvedByDifficulty: z.array(SolvedByDifficultySchema),
  solvedByKind: z.array(SolvedByKindSchema),
  acceptanceRate: z.number().min(0).max(1),
  languages: z.array(ProfileLanguageSchema),
  skills: z.array(ProfileSkillSchema),
  topTags: z.array(TagCoverageSchema),
  activity: ProfileActivitySchema,
  recentSolves: z.array(RecentSolveSchema),
  portfolio: z.array(PortfolioArtifactSchema).default([]),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;
