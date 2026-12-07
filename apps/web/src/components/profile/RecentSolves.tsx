import { Link } from 'react-router';
import type { RecentSolve } from '@analyst-edu/shared';

interface RecentSolvesProps {
  solves: RecentSolve[];
}

function difficultyLabel(difficulty: number): string {
  if (difficulty <= 2) return 'Easy';
  if (difficulty === 3) return 'Medium';
  return 'Hard';
}

export function RecentSolves({ solves }: RecentSolvesProps) {
  if (solves.length === 0) {
    return (
      <section className="rounded-xl border border-[var(--ds-border-color)] bg-[var(--ds-background-100)] p-5 shadow-[var(--ds-shadow-sm)]">
        <h2 className="text-lg font-semibold tracking-tight text-[var(--ds-gray-1000)]">
          Recent solves
        </h2>
        <p className="mt-2 text-sm text-[var(--ds-gray-900)]">
          No first-time passes yet.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-[var(--ds-border-color)] bg-[var(--ds-background-100)] p-5 shadow-[var(--ds-shadow-sm)]">
      <h2 className="text-lg font-semibold tracking-tight text-[var(--ds-gray-1000)]">
        Recent solves
      </h2>
      <ul className="mt-3 divide-y divide-[var(--ds-border-color)]">
        {solves.map((solve) => (
          <li
            key={`${solve.taskId}-${solve.solvedAt}`}
            className="flex flex-wrap items-baseline justify-between gap-2 py-2.5"
          >
            <div className="min-w-0">
              <Link
                to={`/tasks/${solve.taskId}`}
                className="font-medium text-[var(--ds-gray-1000)] hover:underline"
              >
                {solve.title}
              </Link>
              <p className="text-xs text-[var(--ds-gray-900)]">
                {solve.kind} · {difficultyLabel(solve.difficulty)}
              </p>
            </div>
            <time
              className="shrink-0 text-xs text-[var(--ds-gray-900)]"
              dateTime={solve.solvedAt}
            >
              {new Date(solve.solvedAt).toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })}
            </time>
          </li>
        ))}
      </ul>
    </section>
  );
}
