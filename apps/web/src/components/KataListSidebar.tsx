import { useEffect, useId, useRef } from 'react';
import { Link } from 'react-router';
import type { TaskSummary } from '../lib/api';

type KataListSidebarProps = {
  open: boolean;
  onClose: () => void;
  skillTitle: string;
  skillHref: string;
  tasks: TaskSummary[];
  currentTaskId: string;
  solvedTaskIds: Set<string>;
};

export function KataListSidebar({
  open,
  onClose,
  skillTitle,
  skillHref,
  tasks,
  currentTaskId,
  solvedTaskIds,
}: KataListSidebarProps) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const solvedCount = tasks.filter((task) => solvedTaskIds.has(task.id)).length;

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/35 backdrop-blur-[1px]"
        aria-label="Close kata list"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex h-full w-full max-w-md flex-col border-s border-slate-200 bg-white shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Kata list
            </p>
            <h2 id={titleId} className="mt-1 text-lg font-semibold text-slate-900">
              <Link
                to={skillHref}
                className="hover:text-teal-800 hover:underline"
                onClick={onClose}
              >
                {skillTitle}
              </Link>
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {solvedCount}/{tasks.length} solved
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="rounded-md border border-slate-300 px-2.5 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        <ul className="flex-1 overflow-y-auto py-2">
          {tasks.length === 0 ? (
            <li className="px-4 py-6 text-sm text-slate-500">
              No katas in this skill yet.
            </li>
          ) : (
            tasks.map((task, index) => {
              const solved = solvedTaskIds.has(task.id);
              const current = task.id === currentTaskId;
              return (
                <li key={task.id}>
                  <Link
                    to={`/tasks/${task.id}`}
                    aria-current={current ? 'page' : undefined}
                    className={[
                      'flex items-start gap-3 px-4 py-3 text-sm transition-colors',
                      current
                        ? 'bg-teal-50 text-teal-950'
                        : 'text-slate-800 hover:bg-slate-50',
                    ].join(' ')}
                    onClick={onClose}
                  >
                    <span
                      className={[
                        'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold',
                        solved
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : current
                            ? 'border-teal-700 text-teal-800'
                            : 'border-slate-300 text-slate-500',
                      ].join(' ')}
                      aria-hidden="true"
                    >
                      {solved ? '✓' : index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium leading-snug">
                        {task.title}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        Rank {task.difficulty}/5
                        {solved ? ' · Solved' : ''}
                        {current ? ' · Current' : ''}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })
          )}
        </ul>
      </aside>
    </div>
  );
}
