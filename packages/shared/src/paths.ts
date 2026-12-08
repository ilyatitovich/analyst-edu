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

export const CareerPathBlockContentSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  description: z.string().default(''),
  competency: z.string().min(1).optional(),
  order: z.number().int().nonnegative(),
  skills: z.array(z.string().min(1)).default([]),
  assessment: z.string().min(1).optional(),
  portfolio_tasks: z.array(z.string().min(1)).default([]),
  mastery_required: z.number().int().positive().optional(),
});
export type CareerPathBlockContent = z.infer<
  typeof CareerPathBlockContentSchema
>;

/** YAML content schema for content/paths/<role>.yaml */
export const CareerPathContentSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  description: z.string().default(''),
  order: z.number().int().default(0),
  competencies: z.array(CareerPathCompetencySchema).min(1),
  items: z.array(CareerPathItemSchema).default([]),
  blocks: z.array(CareerPathBlockContentSchema).default([]),
});
export type CareerPathContent = z.infer<typeof CareerPathContentSchema>;

export const CareerPathSummarySchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  sortOrder: z.number().int(),
  competencies: z.array(CareerPathCompetencySchema),
  hasBlocks: z.boolean().optional(),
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

export const BlockProgressStatusSchema = z.enum([
  'locked',
  'available',
  'in_progress',
  'passed',
]);
export type BlockProgressStatus = z.infer<typeof BlockProgressStatusSchema>;

export const PathBlockSkillProgressSchema = z.object({
  slug: z.string(),
  title: z.string(),
  trackSlug: z.string().optional(),
  mastered: z.boolean(),
  solvedKataCount: z.number().int().nonnegative(),
  masteryKataCount: z.number().int().positive(),
  /** Total katas/quizzes in the skill (may exceed masteryKataCount). */
  taskCount: z.number().int().nonnegative(),
});
export type PathBlockSkillProgress = z.infer<
  typeof PathBlockSkillProgressSchema
>;

export const PathBlockSummarySchema = z.object({
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  competency: z.string().optional(),
  order: z.number().int(),
  status: BlockProgressStatusSchema,
  skillsMastered: z.number().int().nonnegative(),
  skillsTotal: z.number().int().nonnegative(),
  assessmentUnlocked: z.boolean(),
  assessmentTaskSlug: z.string().optional(),
  assessmentPassed: z.boolean(),
  assessmentScore: z.number().nullable().optional(),
  portfolioTaskSlugs: z.array(z.string()).default([]),
  portfolioCompleted: z.number().int().nonnegative().optional(),
  portfolioTotal: z.number().int().nonnegative().optional(),
});
export type PathBlockSummary = z.infer<typeof PathBlockSummarySchema>;

export const ExperienceLevelSchema = z.enum([
  'beginner',
  'intermediate',
  'advanced',
]);
export type ExperienceLevel = z.infer<typeof ExperienceLevelSchema>;

export const PathEnrollmentStatusSchema = z.enum([
  'active',
  'completed',
  'paused',
]);
export type PathEnrollmentStatus = z.infer<typeof PathEnrollmentStatusSchema>;

export const PathEnrollmentSchema = z.object({
  pathSlug: z.string(),
  status: PathEnrollmentStatusSchema,
  currentBlockSlug: z.string().nullable(),
  domainSlug: z.string().nullable().optional(),
  domainTitle: z.string().nullable().optional(),
  experienceLevel: ExperienceLevelSchema.nullable().optional(),
  startedAt: z.string().datetime(),
  completedAt: z.string().datetime().nullable(),
});
export type PathEnrollment = z.infer<typeof PathEnrollmentSchema>;

/** YAML content schema for content/domains/<domain>.yaml */
export const DomainSpecializationContentSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  description: z.string().default(''),
  roles: z.array(z.string().min(1)).min(1),
  dataset: z.string().min(1).optional(),
  metric_slugs: z.array(z.string().min(1)).default([]),
  insert_after: z.string().min(1),
  portfolio_tasks: z.array(z.string().min(1)).default([]),
  order: z.number().int().default(0),
  blocks: z.array(CareerPathBlockContentSchema).default([]),
});
export type DomainSpecializationContent = z.infer<
  typeof DomainSpecializationContentSchema
>;

export const DomainSpecializationSummarySchema = z.object({
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  roles: z.array(z.string()),
  dataset: z.string().nullable().optional(),
  metricSlugs: z.array(z.string()).default([]),
  insertAfter: z.string(),
  portfolioTaskSlugs: z.array(z.string()).default([]),
  sortOrder: z.number().int(),
  blockOutline: z
    .array(z.object({ slug: z.string(), title: z.string() }))
    .default([]),
});
export type DomainSpecializationSummary = z.infer<
  typeof DomainSpecializationSummarySchema
>;

export const EnrollPathRequestSchema = z.object({
  domainSlug: z.string().min(1).optional(),
  experienceLevel: ExperienceLevelSchema.optional(),
});
export type EnrollPathRequest = z.infer<typeof EnrollPathRequestSchema>;

export const UpdatePathEnrollmentRequestSchema = z
  .object({
    domainSlug: z.string().min(1).optional(),
    experienceLevel: ExperienceLevelSchema.optional(),
    focus: z.boolean().optional(),
    status: z.enum(['active', 'paused']).optional(),
  })
  .refine(
    (value) =>
      value.domainSlug !== undefined ||
      value.experienceLevel !== undefined ||
      value.focus !== undefined ||
      value.status !== undefined,
    { message: 'At least one field is required' },
  );
export type UpdatePathEnrollmentRequest = z.infer<
  typeof UpdatePathEnrollmentRequestSchema
>;

export const JourneySummarySchema = z.object({
  pathSlug: z.string(),
  pathTitle: z.string(),
  status: PathEnrollmentStatusSchema,
  domainSlug: z.string().nullable(),
  domainTitle: z.string().nullable(),
  experienceLevel: ExperienceLevelSchema.nullable(),
  currentBlockSlug: z.string().nullable(),
  focused: z.boolean(),
  nextTaskId: z.string().nullable().optional(),
  continueBlockSlug: z.string().nullable().optional(),
});
export type JourneySummary = z.infer<typeof JourneySummarySchema>;

export const CareerPathDetailSchema = CareerPathSummarySchema.extend({
  items: z.array(
    CareerPathItemSchema.extend({
      taskId: z.string().optional(),
      skillSlug: z.string().optional(),
      trackSlug: z.string().optional(),
      completed: z.boolean().optional(),
    }),
  ),
  blocks: z.array(PathBlockSummarySchema).default([]),
  enrollment: PathEnrollmentSchema.nullable().optional(),
  requiresDomain: z.boolean().optional(),
  availableDomains: z.array(DomainSpecializationSummarySchema).optional(),
});
export type CareerPathDetail = z.infer<typeof CareerPathDetailSchema>;

export const PathBlockDetailSchema = PathBlockSummarySchema.extend({
  pathSlug: z.string(),
  pathTitle: z.string(),
  skills: z.array(PathBlockSkillProgressSchema),
  previousBlockSlug: z.string().nullable(),
  nextBlockSlug: z.string().nullable(),
  lastMistakes: z
    .array(
      z.object({
        taskId: z.string(),
        passed: z.boolean(),
        tags: z.array(z.string()).default([]),
      }),
    )
    .optional(),
});
export type PathBlockDetail = z.infer<typeof PathBlockDetailSchema>;

export const PortfolioArtifactSchema = z.object({
  id: z.string(),
  pathSlug: z.string(),
  taskId: z.string(),
  title: z.string(),
  summary: z.string(),
  notebookId: z.string().nullable(),
  visibility: z.string(),
  publishedAt: z.string().datetime(),
});
export type PortfolioArtifact = z.infer<typeof PortfolioArtifactSchema>;

export const PublishPortfolioRequestSchema = z.object({
  pathSlug: z.string().min(1),
  taskId: z.string().min(1),
  title: z.string().min(1).max(200).optional(),
  summary: z.string().max(2000).default(''),
  notebookId: z.string().min(1).optional(),
});
export type PublishPortfolioRequest = z.infer<
  typeof PublishPortfolioRequestSchema
>;

/** Pass threshold for block exit assessments (mocks). */
export const BLOCK_ASSESSMENT_PASS_SCORE = 0.7;
