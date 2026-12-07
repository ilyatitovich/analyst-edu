import * as z from 'zod';

const DEFAULT_JWT = 'dev-only-change-me-analyst-edu-jwt-secret';

/**
 * Fail fast when production is misconfigured.
 * Dev keeps permissive defaults so `pnpm dev` works out of the box.
 */
export function assertEnvSafe(): void {
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  if (nodeEnv !== 'production') {
    return;
  }

  const schema = z.object({
    JWT_SECRET: z
      .string()
      .min(32, 'JWT_SECRET must be at least 32 characters in production')
      .refine((value) => value !== DEFAULT_JWT, {
        message: 'JWT_SECRET must not use the development default in production',
      }),
    WEB_ORIGIN: z.string().url(),
    AUTH_COOKIE_SECURE: z
      .string()
      .optional()
      .refine((value) => value === 'true' || value === '1', {
        message: 'AUTH_COOKIE_SECURE must be true in production',
      }),
  });

  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const detail = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid production environment: ${detail}`);
  }
}
