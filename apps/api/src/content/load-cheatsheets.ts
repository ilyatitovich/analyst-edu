import { join } from 'node:path';
import { readFile } from 'node:fs/promises';
import { parse as parseYaml } from 'yaml';
import {
  CheatsheetIndexSchema,
  type CheatsheetDetail,
} from '@analyst-edu/shared';
import { resolveContentRoot } from './resolve-content-root.js';

export async function loadCheatsheets(
  contentRoot?: string,
): Promise<CheatsheetDetail[]> {
  const root = contentRoot ?? (await resolveContentRoot());
  const dir = join(root, 'cheatsheets');
  const indexPath = join(dir, 'index.yaml');
  const rawText = await readFile(indexPath, 'utf8');
  const index = CheatsheetIndexSchema.parse(parseYaml(rawText));

  const sheets: CheatsheetDetail[] = [];
  for (let i = 0; i < index.sheets.length; i += 1) {
    const entry = index.sheets[i]!;
    const bodyPath = join(dir, `${entry.slug}.md`);
    const bodyMd = await readFile(bodyPath, 'utf8');
    sheets.push({
      slug: entry.slug,
      title: entry.title,
      description: entry.description,
      trackSlug: entry.trackSlug,
      tags: entry.tags,
      sortOrder: i,
      bodyMd: bodyMd.trimEnd() + '\n',
    });
  }
  return sheets;
}
