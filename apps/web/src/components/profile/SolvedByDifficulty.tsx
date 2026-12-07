import type { SolvedByDifficulty as SolvedRow } from '@analyst-edu/shared';
import { ProgressRing } from '../ProgressRing';

const LABELS: Record<string, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

const BAR_CLASS: Record<string, string> = {
  easy: 'bg-emerald-600',
  medium: 'bg-amber-500',
  hard: 'bg-rose-600',
};

interface SolvedByDifficultyProps {
  rows: SolvedRow[];
  acceptanceRate: number;
}

export function SolvedByDifficulty({
  rows,
  acceptanceRate,
}: SolvedByDifficultyProps) {
  const solved = rows.reduce((sum, row) => sum + row.solved, 0);
  const total = rows.reduce((sum, row) => sum + row.total, 0);

  return (
    <section className="rounded-xl border border-[var(--ds-border-color)] bg-[var(--ds-background-100)] p-5 shadow-[var(--ds-shadow-sm)]">
      <h2 className="text-lg font-semibold tracking-tight text-[var(--ds-gray-1000)]">
        Solved
      </h2>
      <div className="mt-4 flex flex-wrap items-center gap-6">
        <ProgressRing
          value={solved}
          max={Math.max(total, 1)}
          size={88}
          stroke={7}
          label={`${solved} of ${total} tasks solved`}
        />
        <div className="min-w-[12rem] flex-1 space-y-3">
          {rows.map((row) => {
            const pct =
              row.total > 0 ? Math.round((row.solved / row.total) * 100) : 0;
            return (
              <div key={row.bucket}>
                <div className="flex justify-between text-sm text-[var(--ds-gray-900)]">
                  <span>{LABELS[row.bucket] ?? row.bucket}</span>
                  <span className="font-medium text-[var(--ds-gray-1000)]">
                    {row.solved}
                    <span className="font-normal text-[var(--ds-gray-900)]">
                      /{row.total}
                    </span>
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--ds-gray-200)]">
                  <div
                    className={`h-full rounded-full ${BAR_CLASS[row.bucket] ?? 'bg-[var(--ds-gray-1000)]'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
          <p className="pt-1 text-sm text-[var(--ds-gray-900)]">
            Acceptance{' '}
            <span className="font-medium text-[var(--ds-gray-1000)]">
              {(acceptanceRate * 100).toFixed(1)}%
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
