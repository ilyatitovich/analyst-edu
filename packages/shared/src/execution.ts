import * as z from 'zod';
import { DialectSchema } from './task.js';
import { QueryResultSchema } from './result.js';

/** Sandbox dataset / schema names available to learners. */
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

export const ExecutionLimitsSchema = z.object({
  maxRows: z.number().int().positive().default(1000),
  statementTimeoutMs: z.number().int().positive().default(5000),
});
export type ExecutionLimits = z.infer<typeof ExecutionLimitsSchema>;

/** Built-in edu datasets plus per-user upload schemas (`u_<userid>_<slug>`). */
export const RunDatasetSchema = z.union([
  DatasetSlugSchema,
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
