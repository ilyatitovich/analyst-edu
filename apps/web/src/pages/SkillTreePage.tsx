import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { PageTitle } from '../components/PageTitle';
import { ProgressRing } from '../components/ProgressRing';
import { useRovingFocus } from '../hooks/useRovingFocus';
import { usePageScopes } from '../keyboard';
import { ApiError, api, type SkillNode } from '../lib/api';

export function SkillTreePage() {
  usePageScopes(['list']);
  const { trackSlug = 'sql' } = useParams();
  const navigate = useNavigate();
  const [lockWarning, setLockWarning] = useState<string | null>(null);

  const track = useQuery({
    queryKey: ['curriculum', 'tracks', trackSlug],
    queryFn: () => api.getTrack(trackSlug),
  });
  const me = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: api.me,
    retry: false,
  });
  const progress = useQuery({
    queryKey: ['progress', 'me'],
    queryFn: api.progress,
    enabled: Boolean(me.data),
    retry: false,
  });

  const progressBySlug = useMemo(() => {
    const map = new Map(
      (progress.data?.skills ?? []).map((skill) => [skill.skillSlug, skill]),
    );
    return map;
  }, [progress.data]);

  const skills = track.data?.skills ?? [];

  const roving = useRovingFocus({
    count: skills.length,
    onActivate: (index) => {
      const skill = skills[index];
      if (!skill || !track.data) return;
      const skillProgress = progressBySlug.get(skill.slug);
      const locked =
        skillProgress?.locked ??
        (skill.prerequisites.length > 0 && index > 0);
      if (locked && !skillProgress?.mastered) {
        setLockWarning(
          `${skill.title} is locked until you master: ${skill.prerequisites.join(', ') || 'prior skills'}.`,
        );
      }
      void navigate(`/learn/${track.data.slug}/${skill.slug}`);
    },
  });

  if (track.isLoading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <p className="text-slate-500">Loading skill tree…</p>
      </main>
    );
  }

  if (track.isError || !track.data) {
    const message =
      track.error instanceof ApiError
        ? track.error.message
        : 'Track not found.';
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <p className="text-rose-700">{message}</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageTitle title={track.data.title} />
      <p className="text-sm font-medium text-teal-700">
        <Link to="/" className="hover:underline">
          Dashboard
        </Link>
        <span aria-hidden="true"> / </span>
        {track.data.title}
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
        {track.data.title}
      </h1>
      <p className="mt-2 max-w-2xl text-slate-600">{track.data.description}</p>

      {lockWarning ? (
        <div
          className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          role="status"
        >
          {lockWarning} You can still open it — mastery of prerequisites is
          recommended.
          <button
            type="button"
            className="ms-2 font-medium underline"
            onClick={() => setLockWarning(null)}
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {trackSlug === 'sql-interview' && progress.data?.tagCoverage?.length ? (
        <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-slate-900">
            Interview readiness
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Coverage by technique tag across solved interview tasks.
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {progress.data.tagCoverage
              .filter((row) =>
                [
                  'fundamentals',
                  'joins',
                  'aggregation',
                  'windows',
                  'ctes',
                  'recursion',
                  'dates',
                  'performance',
                  'design',
                  'nulls',
                  'anti-join',
                  'transactions',
                ].some(
                  (key) =>
                    row.tag === key ||
                    row.tag.startsWith(key) ||
                    key.startsWith(row.tag),
                ) || row.total >= 3,
              )
              .slice(0, 16)
              .map((row) => (
                <li
                  key={row.tag}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
                >
                  <span className="font-medium text-slate-800">{row.tag}</span>
                  <span className="tabular-nums text-slate-600">
                    {row.solved}/{row.total}
                  </span>
                </li>
              ))}
          </ul>
        </section>
      ) : null}

      <ol className="mt-8 space-y-3" aria-label="Skill tree">
        {track.data.skills.map((skill, index) => (
          <SkillTreeNode
            key={skill.slug}
            skill={skill}
            index={index}
            progress={progressBySlug.get(skill.slug)}
            onLockedOpen={() =>
              setLockWarning(
                `${skill.title} is locked until you master: ${skill.prerequisites.join(', ') || 'prior skills'}.`,
              )
            }
            trackSlug={track.data.slug}
            itemProps={roving.getItemProps(index)}
          />
        ))}
      </ol>
    </main>
  );
}

function SkillTreeNode({
  skill,
  index,
  progress,
  onLockedOpen,
  trackSlug,
  itemProps,
}: {
  skill: SkillNode;
  index: number;
  progress:
    | {
        solvedKataCount: number;
        masteryKataCount: number;
        mastered: boolean;
        locked: boolean;
      }
    | undefined;
  onLockedOpen: () => void;
  trackSlug: string;
  itemProps: ReturnType<
    ReturnType<typeof useRovingFocus>['getItemProps']
  >;
}) {
  const locked =
    progress?.locked ?? (skill.prerequisites.length > 0 && index > 0);
  const mastered = progress?.mastered ?? false;
  const solved = progress?.solvedKataCount ?? 0;
  const totalKatas = skill.taskCount;
  const masteryTarget = progress?.masteryKataCount ?? skill.masteryKataCount;

  const to = `/learn/${trackSlug}/${skill.slug}`;

  return (
    <li className="relative">
      {index > 0 ? (
        <div
          className="absolute start-7 -top-3 h-3 w-px bg-slate-300"
          aria-hidden="true"
        />
      ) : null}
      <div
        className={[
          'flex flex-wrap items-center gap-4 rounded-xl border px-4 py-3',
          mastered
            ? 'border-teal-300 bg-teal-50/70'
            : locked
              ? 'border-slate-200 bg-slate-50/90'
              : 'border-slate-200 bg-white',
        ].join(' ')}
      >
        <ProgressRing
          value={solved}
          max={Math.max(totalKatas, 1)}
          mastered={mastered}
          locked={locked && !mastered}
          label={`${skill.title} progress`}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-slate-900">
              <Link
                {...itemProps}
                to={to}
                className="outline-none hover:text-teal-800"
                onClick={locked && !mastered ? onLockedOpen : undefined}
              >
                {skill.title}
              </Link>
            </h2>
            {locked && !mastered ? (
              <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                Soft-locked
              </span>
            ) : null}
            {mastered ? (
              <span className="rounded bg-teal-100 px-2 py-0.5 text-xs font-medium text-teal-800">
                Mastered
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-slate-600">{skill.description}</p>
          <p className="mt-1 text-xs text-slate-500">
            {solved}/{totalKatas} solved
            {!mastered && masteryTarget > 0
              ? ` · master after ${masteryTarget} (+1 hard)`
              : ''}
            {skill.prerequisites.length
              ? ` · requires ${skill.prerequisites.join(', ')}`
              : ''}
          </p>
        </div>
        {locked && !mastered ? (
          <Link
            to={to}
            tabIndex={-1}
            className="rounded-md border border-amber-300 px-3 py-1.5 text-sm font-medium text-amber-900 hover:bg-amber-50"
            onClick={onLockedOpen}
          >
            Open anyway
          </Link>
        ) : (
          <Link
            to={to}
            tabIndex={-1}
            className="rounded-md bg-teal-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-800"
          >
            Open
          </Link>
        )}
      </div>
    </li>
  );
}
