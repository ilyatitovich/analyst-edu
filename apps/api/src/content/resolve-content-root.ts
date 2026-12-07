import { readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Resolve the content/ directory. Prefers CONTENT_ROOT, then walks up from cwd
 * and from this file looking for content/sql or content/tracks.yaml.
 */
export async function resolveContentRoot(
  startDir = process.cwd(),
): Promise<string> {
  if (process.env.CONTENT_ROOT) {
    return resolve(process.env.CONTENT_ROOT);
  }

  const candidates = [
    startDir,
    join(startDir, '..'),
    join(startDir, '../..'),
    join(startDir, '../../..'),
    join(fileURLToPath(new URL('.', import.meta.url)), '../../../../'),
  ];

  for (const candidate of candidates) {
    const root = resolve(candidate, 'content');
    try {
      const entries = await readdir(root);
      if (
        entries.includes('sql') ||
        entries.includes('metrics') ||
        entries.includes('cheatsheets') ||
        entries.includes('tracks.yaml')
      ) {
        return root;
      }
    } catch {
      // try next
    }
  }

  throw new Error(
    'Could not locate content/ directory. Set CONTENT_ROOT or run from the repo root.',
  );
}
