import { readFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';

export async function resolveMaybePath(
  baseDir: string,
  value: string,
): Promise<string> {
  if (looksLikeRelativePath(value)) {
    const absolute = isAbsolute(value) ? value : join(baseDir, value);
    return (await readFile(absolute, 'utf8')).trim();
  }
  return value.trim();
}

export async function resolveOptionalPath(
  baseDir: string,
  value: string | undefined,
): Promise<string> {
  if (!value || value.trim() === '') {
    return '';
  }
  if (!looksLikeRelativePath(value)) {
    return value.trim();
  }
  const absolute = isAbsolute(value) ? value : join(baseDir, value);
  try {
    return (await readFile(absolute, 'utf8')).trim();
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : undefined;
    if (code === 'ENOENT') {
      return '';
    }
    throw error;
  }
}

export function looksLikeRelativePath(value: string): boolean {
  if (value.includes('\n')) {
    return false;
  }
  return (
    value.startsWith('./') ||
    value.startsWith('../') ||
    /\.(md|sql|txt|py|json|ya?ml)$/i.test(value)
  );
}
