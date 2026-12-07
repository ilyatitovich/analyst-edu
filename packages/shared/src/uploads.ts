import * as z from 'zod';

export const UserDatasetSummarySchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  schemaName: z.string().min(1),
  tableName: z.string().min(1),
  rowCount: z.number().int().nonnegative(),
  isPublic: z.boolean(),
  columns: z.array(
    z.object({
      name: z.string().min(1),
      type: z.string().min(1),
    }),
  ),
  createdAt: z.string().datetime(),
});
export type UserDatasetSummary = z.infer<typeof UserDatasetSummarySchema>;

export const UploadDatasetMetaSchema = z.object({
  title: z.string().min(1).max(200),
  slug: z
    .string()
    .min(1)
    .max(64)
    .regex(/^[a-z][a-z0-9_]*$/),
  isPublic: z.boolean().default(false),
});
export type UploadDatasetMeta = z.infer<typeof UploadDatasetMetaSchema>;
