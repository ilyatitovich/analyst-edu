import type { KataStatus } from '@analyst-edu/shared';

const LABELS: Record<KataStatus, string> = {
  todo: 'Todo',
  attempted: 'Attempted',
  solved: 'Solved',
};

const STYLES: Record<KataStatus, string> = {
  todo: 'bg-slate-100 text-slate-600',
  attempted: 'bg-amber-100 text-amber-900',
  solved: 'bg-green-100 text-green-900',
};

export function KataStatusBadge({
  status,
  className = '',
}: {
  status: KataStatus;
  className?: string;
}) {
  return (
    <span
      className={[
        'inline-flex items-center rounded px-2 py-0.5 text-xs font-medium',
        STYLES[status],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {LABELS[status]}
    </span>
  );
}

export function KataStatusMark({
  status,
  index,
  current = false,
}: {
  status: KataStatus;
  index: number;
  current?: boolean;
}) {
  if (status === 'solved') {
    return (
      <span
        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-green-600 bg-green-600 text-[11px] font-semibold text-white"
        aria-label="Solved"
      >
        ✓
      </span>
    );
  }

  if (status === 'attempted') {
    return (
      <span
        className={[
          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold',
          current
            ? 'border-amber-600 bg-amber-50 text-amber-800'
            : 'border-amber-500 text-amber-700',
        ].join(' ')}
        aria-label="Attempted"
      >
        !
      </span>
    );
  }

  return (
    <span
      className={[
        'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold',
        current
          ? 'border-slate-500 bg-slate-100 text-slate-700'
          : 'border-slate-300 text-slate-500',
      ].join(' ')}
      aria-label="Todo"
    >
      {index}
    </span>
  );
}
