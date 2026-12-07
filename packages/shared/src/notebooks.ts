import * as z from 'zod';
import { DialectSchema } from './task.js';

export const NotebookCellTypeSchema = z.enum(['python', 'markdown', 'sql']);
export type NotebookCellType = z.infer<typeof NotebookCellTypeSchema>;

export const NotebookCellSchema = z.object({
  id: z.string().min(1),
  type: NotebookCellTypeSchema,
  source: z.string().default(''),
  /** SQL cells only. */
  dialect: DialectSchema.optional(),
  /** Variable name to bind SQL result into (pandas DataFrame). */
  bindAs: z.string().optional(),
  /** Execution counter after a successful run. */
  executionCount: z.number().int().nonnegative().optional(),
});
export type NotebookCell = z.infer<typeof NotebookCellSchema>;

export const NotebookCreateSchema = z.object({
  title: z.string().min(1).max(200),
  dataset: z.string().min(1).optional(),
  cells: z.array(NotebookCellSchema).default([]),
  taskId: z.string().min(1).optional(),
});
export type NotebookCreate = z.infer<typeof NotebookCreateSchema>;

export const NotebookUpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  dataset: z.string().min(1).nullable().optional(),
  cells: z.array(NotebookCellSchema).optional(),
});
export type NotebookUpdate = z.infer<typeof NotebookUpdateSchema>;

export const NotebookSummarySchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  dataset: z.string().nullable(),
  taskId: z.string().nullable(),
  updatedAt: z.string().datetime(),
  createdAt: z.string().datetime(),
});
export type NotebookSummary = z.infer<typeof NotebookSummarySchema>;

export const NotebookDetailSchema = NotebookSummarySchema.extend({
  cells: z.array(NotebookCellSchema),
});
export type NotebookDetail = z.infer<typeof NotebookDetailSchema>;
