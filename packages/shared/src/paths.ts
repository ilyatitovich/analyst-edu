import * as z from 'zod';

export const CareerPathCompetencySchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  weight: z.number().min(0).max(1),
  description: z.string().default(''),
});
export type CareerPathCompetency = z.infer<typeof CareerPathCompetencySchema>;

export const CareerPathItemSchema = z.object({
  kind: z.enum(['skill', 'task', 'module']),
  ref: z.string().min(1),
  title: z.string().min(1),
  competency: z.string().min(1).optional(),
  order: z.number().int().nonnegative(),
});
export type CareerPathItem = z.infer<typeof CareerPathItemSchema>;

/** YAML content schema for content/paths/<role>.yaml */
export const CareerPathContentSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  description: z.string().default(''),
  order: z.number().int().default(0),
  competencies: z.array(CareerPathCompetencySchema).min(1),
  items: z.array(CareerPathItemSchema).default([]),
});
export type CareerPathContent = z.infer<typeof CareerPathContentSchema>;

export const CareerPathSummarySchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  sortOrder: z.number().int(),
  competencies: z.array(CareerPathCompetencySchema),
});
export type CareerPathSummary = z.infer<typeof CareerPathSummarySchema>;

export const CompetencyReadinessSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  weight: z.number(),
  score: z.number().min(0).max(1),
  solved: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
});
export type CompetencyReadiness = z.infer<typeof CompetencyReadinessSchema>;

export const CareerPathReadinessSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  overall: z.number().min(0).max(1),
  competencies: z.array(CompetencyReadinessSchema),
  nextTaskId: z.string().nullable(),
  weakestCompetency: z.string().nullable(),
});
export type CareerPathReadiness = z.infer<typeof CareerPathReadinessSchema>;

export const CareerPathDetailSchema = CareerPathSummarySchema.extend({
  items: z.array(
    CareerPathItemSchema.extend({
      taskId: z.string().optional(),
      skillSlug: z.string().optional(),
      trackSlug: z.string().optional(),
      completed: z.boolean().optional(),
    }),
  ),
});
export type CareerPathDetail = z.infer<typeof CareerPathDetailSchema>;
