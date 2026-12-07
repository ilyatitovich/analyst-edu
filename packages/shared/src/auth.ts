import * as z from 'zod';

export const RegisterRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  displayName: z.string().min(1).max(80).optional(),
});
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;

export const LoginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(128),
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const PublicUserSchema = z.object({
  id: z.string().min(1),
  email: z.string().nullable(),
  username: z.string().min(3).max(30),
  displayName: z.string(),
  avatarUrl: z.string().nullable().optional(),
  xp: z.number().int().nonnegative(),
  rank: z.string(),
  streakDays: z.number().int().nonnegative(),
});
export type PublicUser = z.infer<typeof PublicUserSchema>;
