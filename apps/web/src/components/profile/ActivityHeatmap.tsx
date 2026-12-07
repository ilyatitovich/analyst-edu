import { buildHeatmapGrid } from '../../lib/heatmap';

interface ActivityHeatmapProps {
  days: Array<{ date: string; count: number }>;
  activeDays: number;
  totalSubmissions: number;
  maxStreak: number;
  today?: string;
}

const LEVEL_CLASS: Record<number, string> = {
  0: 'bg-[var(--ds-gray-200)]',
  1: 'bg-[color-mix(in_srgb,var(--ds-gray-1000)_25%,var(--ds-gray-200))]',
  2: 'bg-[color-mix(in_srgb,var(--ds-gray-1000)_45%,var(--ds-gray-200))]',
  3: 'bg-[color-mix(in_srgb,var(--ds-gray-1000)_70%,var(--ds-gray-200))]',
  4: 'bg-[var(--ds-gray-1000)]',
};

function todayUtc(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function ActivityHeatmap({
  days,
  activeDays,
  totalSubmissions,
  maxStreak,
  today = todayUtc(),
}: ActivityHeatmapProps) {
  const weeks = buildHeatmapGrid(days, today);

  return (
    <section
      className="rounded-xl border border-[var(--ds-border-color)] bg-[var(--ds-background-100)] p-5 shadow-[var(--ds-shadow-sm)]"
      aria-label="Submission activity"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold tracking-tight text-[var(--ds-gray-1000)]">
          Activity
        </h2>
        <p className="text-sm text-[var(--ds-gray-900)]">
          {totalSubmissions} submissions · {activeDays} active days ·{' '}
          {maxStreak}-day max streak
        </p>
      </div>
      <div className="mt-4 overflow-x-auto">
        <div
          className="inline-grid gap-1"
          style={{
            gridTemplateColumns: `repeat(${weeks.length}, 11px)`,
            gridTemplateRows: 'repeat(7, 11px)',
            gridAutoFlow: 'column',
          }}
          role="img"
          aria-label={`${totalSubmissions} submissions over the last year`}
        >
          {weeks.flatMap((week) =>
            week.map((cell) => (
              <div
                key={cell.date}
                className={[
                  'size-[11px] rounded-[2px]',
                  cell.inRange
                    ? LEVEL_CLASS[cell.level]
                    : 'bg-transparent',
                ].join(' ')}
                title={
                  cell.inRange
                    ? `${cell.count} submission${cell.count === 1 ? '' : 's'} on ${cell.date}`
                    : undefined
                }
                aria-label={
                  cell.inRange
                    ? `${cell.count} submissions on ${cell.date}`
                    : undefined
                }
              />
            )),
          )}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-1.5 text-xs text-[var(--ds-gray-900)]">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((level) => (
          <span
            key={level}
            className={`size-[11px] rounded-[2px] ${LEVEL_CLASS[level]}`}
            aria-hidden="true"
          />
        ))}
        <span>More</span>
      </div>
    </section>
  );
}
