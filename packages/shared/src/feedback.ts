import * as z from 'zod';

export const WrittenFeedbackRequestSchema = z.object({
  taskId: z.string().min(1),
  text: z.string().min(20).max(20_000),
  checklist: z.array(z.string().min(1)).default([]),
});
export type WrittenFeedbackRequest = z.infer<typeof WrittenFeedbackRequestSchema>;

export const WrittenFeedbackResponseSchema = z.object({
  provider: z.enum(['llm', 'checklist']),
  score: z.number().min(0).max(1),
  summary: z.string().min(1),
  checklist: z.array(
    z.object({
      item: z.string(),
      passed: z.boolean(),
      note: z.string().optional(),
    }),
  ),
  suggestions: z.array(z.string()).default([]),
});
export type WrittenFeedbackResponse = z.infer<
  typeof WrittenFeedbackResponseSchema
>;
