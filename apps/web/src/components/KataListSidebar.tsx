import { useEffect, useId, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router';
import type { KataStatus } from '@analyst-edu/shared';
import type { TaskSummary } from '../lib/api';
import { resolveKataStatus } from '../lib/kata-status';
import { useRovingFocus } from '../hooks/useRovingFocus';
import { Dialog } from './Dialog';
import { KataStatusBadge, KataStatusMark } from './KataStatusBadge';

type KataListSidebarProps = {
  open: boolean;
  onClose: () => void;
  skillTitle: string;
  skillHref: string;
  tasks: TaskSummary[];
  currentTaskId: string;
  statuses: Map<string, Exclude<KataStatus, 'todo'>>;
};

export function KataListSidebar({
  open,
  onClose,
  skillTitle,
  skillHref,
  tasks,
  currentTaskId,
  statuses,
}: KataListSidebarProps) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const solvedCount = tasks.filter(
    (task) => resolveKataStatus(task.id, statuses) === 'solved',
  ).length;
  const attemptedCount = tasks.filter(
    (task) => resolveKataStatus(task.id, statuses) === 'attempted',
  ).length;

  const initialIndex = useMemo(() => {
    const index = tasks.findIndex((task) => task.id === currentTaskId);
    return index >= 0 ? index : 0;
  }, [tasks, currentTaskId]);

  const roving = useRovingFocus({
    count: tasks.length,
    onActivate: (index) => {
      const task = tasks[index];
      if (!task) return;
      onClose();
      void navigate(`/tasks/${task.id}`);
    },
  });

  const { setActiveIndex } = roving;
  useEffect(() => {
    if (open) setActiveIndex(initialIndex);
  }, [open, initialIndex, setActiveIndex]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Kata list · ${skillTitle}`}
      placement="end"
      initialFocusRef={closeRef}
      className="dialog-drawer"
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-4">
        <div>
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            Kata list
          </p>
          <h2
            id={titleId}
            className="mt-1 text-lg font-semibold text-slate-900"
          >
            <Link
              to={skillHref}
              className="hover:text-teal-800 hover:underline"
              onClick={onClose}
            >
              {skillTitle}
            </Link>
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {solvedCount} solved
            {attemptedCount ? ` · ${attemptedCount} attempted` : ''}
            {' · '}
            {tasks.length} total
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

      <ul className="flex-1 overflow-y-auto py-2" role="listbox" aria-label="Katas">
        {tasks.length === 0 ? (
          <li className="px-4 py-6 text-sm text-slate-500">
            No katas in this skill yet.
          </li>
        ) : (
          tasks.map((task, index) => {
            const status = resolveKataStatus(task.id, statuses);
            const current = task.id === currentTaskId;
            const itemProps = roving.getItemProps(index);
            return (
              <li key={task.id} role="none">
                <Link
                  {...itemProps}
                  to={`/tasks/${task.id}`}
                  role="option"
                  aria-selected={current || roving.activeIndex === index}
                  aria-current={current ? 'page' : undefined}
                  className={[
                    'flex items-start gap-3 px-4 py-3 text-sm transition-colors outline-none',
                    current
                      ? 'bg-teal-50 text-teal-950'
                      : 'text-slate-800 hover:bg-slate-50',
                  ].join(' ')}
                  onClick={onClose}
                >
                  <KataStatusMark
                    status={status}
                    index={index + 1}
                    current={current}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-medium leading-snug">
                        {task.title}
                      </span>
                      <KataStatusBadge status={status} />
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      Rank {task.difficulty}/5
                      {current ? ' · Current' : ''}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })
        )}
      </ul>
    </Dialog>
  );
}
