import { dirname, join } from 'node:path';
import {
  DialectSchema,
  MetricContentSchema,
  type Dialect,
  type MetricContent,
} from '@analyst-edu/shared';
import { parse as parseYaml } from 'yaml';
import { readFile } from 'node:fs/promises';
import { collectYamlFiles } from './load-content-tasks.js';
import { resolveMaybePath } from './path-utils.js';
import { resolveContentRoot } from './resolve-content-root.js';

export interface LoadedMetric {
  metric: MetricContent;
  sourcePath: string;
}

export async function loadMetrics(
  contentRoot?: string,
): Promise<LoadedMetric[]> {
  const root = contentRoot ?? (await resolveContentRoot());
  const metricsRoot = join(root, 'metrics');
  const files = await collectYamlFiles(metricsRoot);
  const loaded: LoadedMetric[] = [];

  for (const filePath of files) {
    loaded.push(await loadMetricFile(filePath));
  }

  loaded.sort((a, b) => a.metric.slug.localeCompare(b.metric.slug));
  return loaded;
}

async function loadMetricFile(filePath: string): Promise<LoadedMetric> {
  const rawText = await readFile(filePath, 'utf8');
  const parsed = MetricContentSchema.parse(parseYaml(rawText));
  const baseDir = dirname(filePath);

  const sql: Partial<Record<Dialect, string>> = {};
  for (const [key, value] of Object.entries(parsed.sql)) {
    const dialect = DialectSchema.safeParse(key);
    if (!dialect.success) {
      continue;
    }
    sql[dialect.data] = await resolveMaybePath(baseDir, value);
  }

  return {
    sourcePath: filePath,
    metric: {
      ...parsed,
      sql,
    },
  };
}
