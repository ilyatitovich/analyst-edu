import { PrismaService } from '../prisma/prisma.service.js';

/** 3–30 chars: starts/ends alphanumeric, middle may include hyphens. */
export const USERNAME_RE = /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/;

export const RESERVED_USERNAMES = new Set([
  'me',
  'settings',
  'admin',
  'api',
  'login',
  'logout',
  'profile',
  'profiles',
  'u',
  'user',
  'users',
  'auth',
  'dashboard',
  'learn',
  'tasks',
  'metrics',
  'notebooks',
  'playground',
  'uploads',
  'paths',
  'mocks',
]);

export function isReservedUsername(username: string): boolean {
  return RESERVED_USERNAMES.has(username.toLowerCase());
}

export function isValidUsername(username: string): boolean {
  return USERNAME_RE.test(username) && !isReservedUsername(username);
}

/** Lowercase slug keeping [a-z0-9-], trimmed hyphens, max 30 chars. */
export function slugifyUsername(seed: string): string {
  const slug = seed
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30)
    .replace(/-+$/g, '');

  if (!slug || slug.length < 3) {
    return 'user';
  }
  if (isReservedUsername(slug)) {
    return 'user';
  }
  // Ensure start/end are alphanumeric after truncation
  const trimmed = slug.replace(/^-+|-+$/g, '');
  if (!trimmed || trimmed.length < 3 || !USERNAME_RE.test(trimmed)) {
    return 'user';
  }
  return trimmed;
}

export async function generateUniqueUsername(
  prisma: Pick<PrismaService, 'user'>,
  seed: string,
): Promise<string> {
  const base = slugifyUsername(seed);
  let candidate = base;
  let n = 2;
  // Cap attempts; fall back to base + random-ish suffix
  while (n < 100) {
    const existing = await prisma.user.findUnique({
      where: { username: candidate },
      select: { id: true },
    });
    if (!existing) {
      return candidate;
    }
    const suffix = `-${n}`;
    candidate = `${base.slice(0, Math.max(2, 30 - suffix.length))}${suffix}`;
    n += 1;
  }
  const fallback = `${base.slice(0, 20)}-${Date.now().toString(36).slice(-6)}`;
  return fallback.slice(0, 30);
}
