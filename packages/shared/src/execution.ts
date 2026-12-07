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
]);
export type DatasetSlug = z.infer<typeof DatasetSlugSchema>;

export const ExecutionLimitsSchema = z.object({
  maxRows: z.number().int().positive().default(1000),
  statementTimeoutMs: z.number().int().positive().default(5000),
});
export type ExecutionLimits = z.infer<typeof ExecutionLimitsSchema>;

export const RunQueryRequestSchema = z.object({
  dialect: DialectSchema.exclude(['mysql']),
  dataset: DatasetSlugSchema,
  sql: z.string().min(1).max(50_000),
});
export type RunQueryRequest = z.infer<typeof RunQueryRequestSchema>;

export const RunQueryResponseSchema = QueryResultSchema;
export type RunQueryResponse = z.infer<typeof RunQueryResponseSchema>;
