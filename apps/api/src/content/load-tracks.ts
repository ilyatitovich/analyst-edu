import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { TracksFileSchema, type Track } from '@analyst-edu/shared';
import { parse as parseYaml } from 'yaml';
import { resolveOptionalPath } from './path-utils.js';
import { resolveContentRoot } from './resolve-content-root.js';

export interface LoadedTracks {
  tracks: Track[];
  sourcePath: string;
}

export async function loadTracks(contentRoot?: string): Promise<LoadedTracks> {
  const root = contentRoot ?? (await resolveContentRoot());
  const sourcePath = join(root, 'tracks.yaml');
  const rawText = await readFile(sourcePath, 'utf8');
  const parsed = TracksFileSchema.parse(parseYaml(rawText));
  const baseDir = dirname(sourcePath);

  const tracks: Track[] = [];
  for (const track of parsed.tracks) {
    const skills = [];
    for (const skill of track.skills) {
      skills.push({
        ...skill,
        theory: await resolveOptionalPath(baseDir, skill.theory),
      });
    }
    tracks.push({ ...track, skills });
  }

  return { tracks, sourcePath };
}
