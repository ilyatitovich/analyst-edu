import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ApiError, api } from '../lib/api';

const PHASE2_TRACKS = [
  {
    slug: 'python',
    title: 'Learn Python',
    description: 'Pandas and scipy in the browser — coming in phase 2.',
  },
  {
    slug: 'statistics',
    title: 'Statistics',
    description: 'Probability, inference, and A/B testing — coming in phase 2.',
  },
];

export function DashboardPage() {
  const tracks = useQuery({
    queryKey: ['curriculum', 'tracks'],
    queryFn: api.listTracks,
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

  const loggedIn =
    !(me.isError && me.error instanceof ApiError && me.error.status === 401) &&
    Boolean(me.data);

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <p className="text-sm font-semibold tracking-[0.2em] text-teal-700 uppercase">
        Analyst Edu
      </p>
      <h1 className="mt-2 max-w-2xl text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
        Practice analyst SQL on real datasets.
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-slate-600">
        Codewars-style katas with Kaggle-like data — Postgres and ClickHouse
        sandboxes, automatic checks, and a skill tree that unlocks as you
        master patterns.
      </p>

      {loggedIn && progress.data ? (
        <section className="mt-8 flex flex-wrap items-center gap-4 rounded-xl border border-teal-200/70 bg-teal-50/80 px-5 py-4">
          <div>
            <p className="text-xs font-medium tracking-wide text-teal-800 uppercase">
              Continue
            </p>
            <p className="mt-1 text-slate-800">
              {progress.data.rank} · {progress.data.xp} XP ·{' '}
              {progress.data.streakDays}-day streak
            </p>
          </div>
          {progress.data.continueTaskId ? (
            <Link
              to={`/tasks/${progress.data.continueTaskId}`}
              className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              Resume task
            </Link>
          ) : (
            <Link
              to="/learn/sql"
              className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              Open skill tree
            </Link>
          )}
        </section>
      ) : null}

      <section className="mt-10">
        <h2 className="text-xl font-semibold text-slate-900">Tracks</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(tracks.data ?? []).map((track) => (
            <TrackCard
              key={track.slug}
              title={track.title}
              description={track.description}
              unlocked={track.unlocked}
              meta={
                track.unlocked
                  ? `${track.skillCount} skills`
                  : 'Locked until phase 2'
              }
              to={track.unlocked ? `/learn/${track.slug}` : undefined}
            />
          ))}
          <TrackCard
            title="Metrics dictionary"
            description="Definitions, formulas, pitfalls, and runnable SQL against edu datasets."
            unlocked
            meta="Coming next"
            to="/playground"
          />
          {PHASE2_TRACKS.filter(
            (extra) => !(tracks.data ?? []).some((t) => t.slug === extra.slug),
          ).map((track) => (
            <TrackCard
              key={track.slug}
              title={track.title}
              description={track.description}
              unlocked={false}
              meta="Locked until phase 2"
            />
          ))}
        </div>
        {tracks.isError ? (
          <p className="mt-4 text-sm text-rose-700">
            Could not load tracks. Is the API running?
          </p>
        ) : null}
      </section>
    </main>
  );
}

function TrackCard({
  title,
  description,
  unlocked,
  meta,
  to,
}: {
  title: string;
  description: string;
  unlocked: boolean;
  meta: string;
  to?: string;
}) {
  const body = (
    <>
      <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
        {meta}
      </p>
      <h3 className="mt-2 text-lg font-semibold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm text-slate-600">{description}</p>
      {!unlocked ? (
        <p className="mt-3 text-xs font-medium text-amber-700">Soft-locked</p>
      ) : null}
    </>
  );

  if (to && unlocked) {
    return (
      <Link
        to={to}
        className="block rounded-xl border border-slate-200 bg-white/90 p-5 shadow-sm transition hover:border-teal-300 hover:shadow-md"
      >
        {body}
      </Link>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-5 opacity-80">
      {body}
    </div>
  );
}
