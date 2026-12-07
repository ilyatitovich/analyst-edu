import type {
  DifficultyBucket,
  ProfileLanguageKey,
} from '@analyst-edu/shared';

/** Easy 1–2, Medium 3, Hard 4–5 (aligned with hardDifficultyMin = 4). */
export function difficultyBucket(difficulty: number): DifficultyBucket {
  if (difficulty <= 2) return 'easy';
  if (difficulty === 3) return 'medium';
  return 'hard';
}

/** Longest run of consecutive calendar days with count > 0 (UTC dates YYYY-MM-DD). */
export function longestStreak(
  days: Array<{ date: string; count: number }>,
): number {
  const active = new Set(
    days.filter((d) => d.count > 0).map((d) => d.date),
  );
  if (active.size === 0) return 0;

  const sorted = [...active].sort();
  let best = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = parseUtcDate(sorted[i - 1]!);
    const curr = parseUtcDate(sorted[i]!);
    const diffDays = Math.round(
      (curr.getTime() - prev.getTime()) / (24 * 60 * 60 * 1000),
    );
    if (diffDays === 1) {
      run += 1;
      best = Math.max(best, run);
    } else {
      run = 1;
    }
  }
  return best;
}

export function languageKey(input: {
  dialect: string | null;
  runtime: string;
  kind: string;
}): ProfileLanguageKey | null {
  if (input.dialect === 'postgres') return 'postgres';
  if (input.dialect === 'clickhouse') return 'clickhouse';
  if (input.dialect === 'mysql') return 'mysql';
  if (input.runtime === 'python' || input.kind === 'notebook') return 'python';
  if (input.runtime === 'excel') return 'excel';
  return null;
}

/** Prefer dialect; fall back to runtime/kind for non-SQL first passes. */
export function languageKeyFromPass(input: {
  dialect: string | null;
  runtime: string;
  kind: string;
  checkMode?: string;
}): ProfileLanguageKey | null {
  const fromDialect = languageKey(input);
  if (fromDialect) return fromDialect;
  if (input.runtime === 'python') return 'python';
  if (input.runtime === 'excel') return 'excel';
  if (input.checkMode === 'chart' || input.kind === 'project') {
    // Only count as chart when explicitly a chart check
    if (input.checkMode === 'chart') return 'chart';
  }
  return null;
}

function parseUtcDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!));
}

export function formatUtcDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function utcDaysAgo(from: Date, days: number): Date {
  const d = new Date(
    Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()),
  );
  d.setUTCDate(d.getUTCDate() - days);
  return d;
}
