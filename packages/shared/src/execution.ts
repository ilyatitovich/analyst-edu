import * as z from 'zod';
import { DialectSchema } from './task.js';
import { QueryResultSchema } from './result.js';

/** All sandbox datasets including hidden grading variants. */
export const DatasetSlugSchema = z.enum([
  'ecommerce',
  'ecommerce_v2',
  'saas',
  'saas_v2',
  'mobile_game',
  'mobile_game_v2',
  'interview',
  'interview_v2',
  'marketing',
  'marketing_v2',
  'finance',
  'finance_v2',
  'ecommerce_incident',
]);
export type DatasetSlug = z.infer<typeof DatasetSlugSchema>;

/** Datasets learners may pick in the playground / notebook / run API. */
export const LearnerDatasetSlugSchema = z.enum([
  'ecommerce',
  'saas',
  'mobile_game',
  'interview',
  'marketing',
  'finance',
  'ecommerce_incident',
]);
export type LearnerDatasetSlug = z.infer<typeof LearnerDatasetSlugSchema>;

export const ExecutionLimitsSchema = z.object({
  maxRows: z.number().int().positive().default(1000),
  statementTimeoutMs: z.number().int().positive().default(5000),
  /** Hard cap on serialized result payload size (defense in depth). */
  maxResultBytes: z.number().int().positive().default(1_048_576),
});
export type ExecutionLimits = z.infer<typeof ExecutionLimitsSchema>;

/** Built-in edu datasets plus per-user upload schemas (`u_<userid>_<slug>`). */
export const RunDatasetSchema = z.union([
  LearnerDatasetSlugSchema,
  z.string().regex(/^u_[a-z0-9_]+$/i, 'Invalid user dataset schema'),
]);
export type RunDataset = z.infer<typeof RunDatasetSchema>;

export const RunQueryRequestSchema = z.object({
  dialect: DialectSchema,
  dataset: RunDatasetSchema,
  sql: z.string().min(1).max(50_000),
});
export type RunQueryRequest = z.infer<typeof RunQueryRequestSchema>;

export const RunQueryResponseSchema = QueryResultSchema;
export type RunQueryResponse = z.infer<typeof RunQueryResponseSchema>;
