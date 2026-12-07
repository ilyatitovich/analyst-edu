import * as z from 'zod';

export const DialectSchema = z.enum(['postgres', 'clickhouse', 'mysql']);
export type Dialect = z.infer<typeof DialectSchema>;

export const CheckModeSchema = z.enum(['resultset', 'scalar', 'rubric']);
export type CheckMode = z.infer<typeof CheckModeSchema>;

export const TaskCheckSchema = z.object({
  mode: CheckModeSchema,
  order_sensitive: z.boolean().default(false),
  float_epsilon: z.number().positive().default(0.01),
  /** When true (default), expected column aliases must match the learner's. */
  match_column_names: z.boolean().default(true),
  hidden_variants: z.array(z.string()).default([]),
});
export type TaskCheck = z.infer<typeof TaskCheckSchema>;

export const TaskKindSchema = z.enum(['kata', 'project']);
export type TaskKind = z.infer<typeof TaskKindSchema>;

export const TaskSchema = z.object({
  id: z.string().min(1),
  skill: z.string().min(1),
  kind: TaskKindSchema.default('kata'),
  difficulty: z.number().int().min(1).max(5),
  dataset: z.string().min(1),
  dialects: z.array(DialectSchema).min(1),
  title: z.string().min(1),
  prompt: z.string().min(1),
  theory_refs: z.array(z.string()).default([]),
  hints: z.array(z.string()).default([]),
  solution: z.partialRecord(DialectSchema, z.string()).optional(),
  check: TaskCheckSchema,
});
export type Task = z.infer<typeof TaskSchema>;

/** Public task payload served to the client (solutions omitted). */
export const PublicTaskSchema = TaskSchema.omit({ solution: true });
export type PublicTask = z.infer<typeof PublicTaskSchema>;
