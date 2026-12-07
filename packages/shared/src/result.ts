import * as z from 'zod';

export const QueryColumnSchema = z.object({
  name: z.string(),
  type: z.string().optional(),
});
export type QueryColumn = z.infer<typeof QueryColumnSchema>;

export const QueryCellSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.null(),
]);
export type QueryCell = z.infer<typeof QueryCellSchema>;

export const QueryResultSchema = z.object({
  columns: z.array(QueryColumnSchema),
  rows: z.array(z.array(QueryCellSchema)),
  durationMs: z.number().nonnegative(),
  truncated: z.boolean().default(false),
  rowCount: z.number().int().nonnegative(),
});
export type QueryResult = z.infer<typeof QueryResultSchema>;

export const ResultDiffSchema = z.object({
  missingRows: z.array(z.array(QueryCellSchema)).default([]),
  extraRows: z.array(z.array(QueryCellSchema)).default([]),
  wrongColumns: z.array(z.string()).default([]),
  message: z.string().optional(),
});
export type ResultDiff = z.infer<typeof ResultDiffSchema>;

export const CheckResultSchema = z.object({
  passed: z.boolean(),
  diff: ResultDiffSchema.optional(),
  visible: QueryResultSchema.optional(),
  durationMs: z.number().nonnegative().optional(),
});
export type CheckResult = z.infer<typeof CheckResultSchema>;
