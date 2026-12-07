import * as z from 'zod';
import { DialectSchema } from './task.js';

/** YAML content schema for metrics/<slug>.yaml */
export const MetricContentSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  domain: z.string().min(1),
  dataset: z.string().min(1),
  definition: z.string().min(1),
  formula: z.string().default(''),
  interpretation: z.string().default(''),
  pitfalls: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  roles: z.array(z.string()).default([]),
  related: z.array(z.string()).default([]),
  parent: z.string().min(1).optional(),
  children: z.array(z.string().min(1)).default([]),
  interview_questions: z.array(z.string()).default([]),
  sql: z.record(z.string(), z.string()).default({}),
  tasks: z.array(z.string().min(1)).default([]),
});
export type MetricContent = z.infer<typeof MetricContentSchema>;

export const MetricDomainSummarySchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  sortOrder: z.number().int(),
  metricCount: z.number().int().nonnegative(),
});
export type MetricDomainSummary = z.infer<typeof MetricDomainSummarySchema>;

export const MetricSummarySchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  definition: z.string(),
  formula: z.string(),
  tags: z.array(z.string()),
  roles: z.array(z.string()),
  dataset: z.string().min(1),
  domain: z.object({
    slug: z.string().min(1),
    title: z.string().min(1),
  }),
  dialects: z.array(DialectSchema),
});
export type MetricSummary = z.infer<typeof MetricSummarySchema>;

export const MetricTaskRefSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  difficulty: z.number().int(),
  skillSlug: z.string().min(1),
});
export type MetricTaskRef = z.infer<typeof MetricTaskRefSchema>;

export const MetricRelatedRefSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  domainSlug: z.string().min(1),
});
export type MetricRelatedRef = z.infer<typeof MetricRelatedRefSchema>;

export const MetricDetailSchema = MetricSummarySchema.extend({
  interpretation: z.string(),
  pitfalls: z.array(z.string()),
  relatedSlugs: z.array(z.string()),
  related: z.array(MetricRelatedRefSchema),
  parentSlug: z.string().nullable(),
  childrenSlugs: z.array(z.string()),
  interviewQuestions: z.array(z.string()),
  sqlByDialect: z.record(z.string(), z.string()),
  tasks: z.array(MetricTaskRefSchema),
});
export type MetricDetail = z.infer<typeof MetricDetailSchema>;
