import type { CheckResult } from '@analyst-edu/shared';
import { NextTaskLink, type NextTaskTarget } from './NextTaskLink';

interface CheckDiffProps {
  check: CheckResult;
  xpAwarded?: number;
  masteredSkill?: boolean;
  nextTask?: NextTaskTarget;
}

function formatRow(row: (string | number | boolean | null)[]): string {
  return row
    .map((cell) => (cell === null ? 'NULL' : String(cell)))
    .join(' | ');
}

export function CheckDiff({
  check,
  xpAwarded,
  masteredSkill,
  nextTask,
}: CheckDiffProps) {
  return (
    <div
      className={[
        'rounded-lg border px-4 py-3 text-sm',
        check.passed
          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
          : 'border-rose-200 bg-rose-50 text-rose-900',
      ].join(' ')}
      role="status"
    >
      <p className="font-semibold">
        {check.passed ? 'Passed' : 'Failed'}
        {typeof xpAwarded === 'number' && xpAwarded > 0
          ? ` · +${xpAwarded} XP`
          : ''}
        {masteredSkill ? ' · Skill mastered!' : ''}
      </p>
      {check.diff?.message ? (
        <p className="mt-1">{check.diff.message}</p>
      ) : null}
      {check.diff?.wrongColumns?.length ? (
        <p className="mt-2">
          Column issues: {check.diff.wrongColumns.join(', ')}
        </p>
      ) : null}
      {check.diff?.missingRows?.length ? (
        <div className="mt-2">
          <p className="font-medium">Missing rows</p>
          <ul className="mt-1 space-y-0.5 font-mono text-xs">
            {check.diff.missingRows.slice(0, 8).map((row, index) => (
              <li key={`missing-${index}`}>{formatRow(row)}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {check.diff?.extraRows?.length ? (
        <div className="mt-2">
          <p className="font-medium">Extra rows</p>
          <ul className="mt-1 space-y-0.5 font-mono text-xs">
            {check.diff.extraRows.slice(0, 8).map((row, index) => (
              <li key={`extra-${index}`}>{formatRow(row)}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {check.passed && nextTask ? <NextTaskLink {...nextTask} /> : null}
    </div>
  );
}
