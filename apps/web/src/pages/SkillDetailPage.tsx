import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { KataStatusBadge } from '../components/KataStatusBadge';
import { Markdown } from '../components/Markdown';
import { PageTitle } from '../components/PageTitle';
import { useRovingFocus } from '../hooks/useRovingFocus';import { usePageScopes } from '../keyboard';
import { ApiError, api } from '../lib/api';
import {
  kataStatusMap,
  resolveKataStatus,
} from '../lib/kata-status';

export function SkillDetailPage() {
  usePageScopes(['list']);
  const navigate = useNavigate();
  const { trackSlug = 'sql', skillSlug = '' } = useParams();
  const skill = useQuery({
    queryKey: ['curriculum', 'skills', skillSlug],
    queryFn: () => api.getSkill(skillSlug),
    enabled: Boolean(skillSlug),
  });
  const me = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: api.me,
    retry: false,
  });
  const loggedIn = Boolean(me.data);
  const progress = useQuery({
    queryKey: ['progress', 'me'],
    queryFn: api.progress,
    enabled: loggedIn,
    retry: false,
  });
  const statuses = useMemo(
    () => kataStatusMap(progress.data?.taskStatuses),
    [progress.data?.taskStatuses],
  );

  const tasks = skill.data?.tasks ?? [];
  const roving = useRovingFocus({
    count: tasks.length,
    onActivate: (index) => {
      const task = tasks[index];
      if (task) void navigate(`/tasks/${task.id}`);
    },
  });

  if (skill.isLoading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <p className="text-slate-500">Loading skill…</p>
      </main>
    );
  }

  if (skill.isError || !skill.data) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <p className="text-rose-700">
          {skill.error instanceof ApiError
            ? skill.error.message
            : 'Skill not found.'}
        </p>
      </main>
    );
  }

  const solvedCount = skill.data.tasks.filter(
    (task) => resolveKataStatus(task.id, statuses) === 'solved',
  ).length;

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageTitle title={skill.data.title} />
      <p className="text-sm font-medium text-teal-700">
        <Link to="/" className="hover:underline">
          Dashboard
        </Link>
        <span aria-hidden="true"> / </span>
        <Link
          to={trackSlug === 'career-roles' ? '/paths' : `/learn/${trackSlug}`}
          className="hover:underline"
        >
          {trackSlug === 'career-roles' ? 'Career paths' : trackSlug}
        </Link>
        <span aria-hidden="true"> / </span>
        {skill.data.title}
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
        {skill.data.title}
      </h1>
      <p className="mt-2 text-slate-600">{skill.data.description}</p>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-slate-900">Theory</h2>
        <article className="mt-3 rounded-xl border border-slate-200 bg-white/90 p-5 text-sm leading-relaxed text-slate-700">
          {skill.data.theoryMd ? (
            <Markdown>{skill.data.theoryMd}</Markdown>
          ) : (
            <p>Theory notes will appear here.</p>
          )}
        </article>
      </section>

      <section className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">Katas</h2>
          {skill.data.tasks.length ? (
            <p className="text-sm text-slate-500">
              {solvedCount}/{skill.data.tasks.length} solved
            </p>
          ) : null}
        </div>
        <ul
          className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white"
          role="listbox"
          aria-label="Katas"
        >
          {skill.data.tasks.length === 0 ? (
            <li className="px-4 py-6 text-sm text-slate-500">
              No katas synced yet for this skill.
            </li>
          ) : (
            skill.data.tasks.map((task, index) => {
              const status = resolveKataStatus(task.id, statuses);
              const props = roving.getItemProps(index);
              return (
                <li key={task.id} role="none">
                  <Link
                    {...props}
                    role="option"
                    aria-selected={roving.activeIndex === index}
                    to={`/tasks/${task.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-teal-50/50 outline-none"
                  >
                    <div>
                      <p className="font-medium text-slate-900">{task.title}</p>
                      <p className="text-xs text-slate-500">
                        {task.id}
                        {task.dataset ? ` · ${task.dataset}` : ` · ${task.kind}`}
                        {task.dialects.length
                          ? ` · ${task.dialects.join(', ')}`
                          : ''}
                      </p>
                      {status === 'solved' &&
                      task.tags &&
                      task.tags.length > 0 ? (
                        <p className="mt-1 flex flex-wrap gap-1">
                          {task.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600"
                            >
                              {tag}
                            </span>
                          ))}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <KataStatusBadge status={status} />
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                        Rank {task.difficulty}/5
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })
          )}
        </ul>
      </section>
    </main>
  );
}
