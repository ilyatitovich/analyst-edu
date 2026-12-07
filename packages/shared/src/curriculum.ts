import * as z from 'zod';

export const TrackSkillSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  description: z.string().default(''),
  theory: z.string().default(''),
  order: z.number().int().nonnegative().default(0),
  mastery_kata_count: z.number().int().positive().default(5),
  hard_difficulty_min: z.number().int().min(1).max(5).default(4),
  prerequisites: z.array(z.string().min(1)).default([]),
});
export type TrackSkill = z.infer<typeof TrackSkillSchema>;

export const TrackSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  description: z.string().default(''),
  order: z.number().int().nonnegative().default(0),
  unlocked: z.boolean().default(true),
  skills: z.array(TrackSkillSchema).default([]),
});
export type Track = z.infer<typeof TrackSchema>;

export const TracksFileSchema = z.object({
  tracks: z.array(TrackSchema).min(1),
});
export type TracksFile = z.infer<typeof TracksFileSchema>;
