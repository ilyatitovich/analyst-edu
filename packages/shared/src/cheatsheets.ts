import * as z from 'zod';

/** One entry in content/cheatsheets/index.yaml */
export const CheatsheetIndexEntrySchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  trackSlug: z.string().min(1),
  tags: z.array(z.string()).default([]),
});
export type CheatsheetIndexEntry = z.infer<typeof CheatsheetIndexEntrySchema>;

export const CheatsheetIndexSchema = z.object({
  sheets: z.array(CheatsheetIndexEntrySchema).min(1),
});
export type CheatsheetIndex = z.infer<typeof CheatsheetIndexSchema>;

export const CheatsheetSummarySchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  trackSlug: z.string().min(1),
  tags: z.array(z.string()),
  sortOrder: z.number().int(),
});
export type CheatsheetSummary = z.infer<typeof CheatsheetSummarySchema>;

export const CheatsheetDetailSchema = CheatsheetSummarySchema.extend({
  bodyMd: z.string(),
});
export type CheatsheetDetail = z.infer<typeof CheatsheetDetailSchema>;
