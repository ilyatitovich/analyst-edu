export interface HeatmapDay {
  date: string;
  count: number;
}

export interface HeatmapCell {
  date: string;
  count: number;
  /** 0 = empty / future padding outside range; 1–4 intensity */
  level: number;
  inRange: boolean;
}

/**
 * Build a Sunday-start grid covering `days` activity plus padding so columns
 * are full weeks. `today` is inclusive (UTC YYYY-MM-DD).
 */
export function buildHeatmapGrid(
  days: HeatmapDay[],
  today: string,
  spanDays = 365,
): HeatmapCell[][] {
  const counts = new Map(days.map((d) => [d.date, d.count]));
  const end = parseUtc(today);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - (spanDays - 1));

  // Pad back to Sunday
  const gridStart = new Date(start);
  while (gridStart.getUTCDay() !== 0) {
    gridStart.setUTCDate(gridStart.getUTCDate() - 1);
  }

  // Pad forward to Saturday
  const gridEnd = new Date(end);
  while (gridEnd.getUTCDay() !== 6) {
    gridEnd.setUTCDate(gridEnd.getUTCDate() + 1);
  }

  const maxCount = Math.max(0, ...days.map((d) => d.count));
  const weeks: HeatmapCell[][] = [];
  const cursor = new Date(gridStart);

  while (cursor.getTime() <= gridEnd.getTime()) {
    const week: HeatmapCell[] = [];
    for (let dow = 0; dow < 7; dow += 1) {
      const date = formatUtc(cursor);
      const inRange =
        cursor.getTime() >= start.getTime() &&
        cursor.getTime() <= end.getTime();
      const count = inRange ? (counts.get(date) ?? 0) : 0;
      week.push({
        date,
        count,
        level: inRange ? intensityLevel(count, maxCount) : 0,
        inRange,
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    weeks.push(week);
  }

  return weeks;
}

export function intensityLevel(count: number, maxCount: number): number {
  if (count <= 0) return 0;
  if (maxCount <= 1) return 4;
  const ratio = count / maxCount;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

function parseUtc(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!));
}

function formatUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
