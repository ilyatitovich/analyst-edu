import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ApiError, api } from '../lib/api';

export function DashboardPage() {
  const tracks = useQuery({
    queryKey: ['curriculum', 'tracks'],
    queryFn: api.listTracks,
  });
  const paths = useQuery({
    queryKey: ['paths'],
    queryFn: api.listPaths,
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
        Prepare for analyst interviews end to end.
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-slate-600">
        SQL, Python, visualisation, statistics, and role paths — with sandboxed
        datasets, automatic checks, notebooks, and readiness scores for Product,
        BI, Data, Marketing, and Finance interviews.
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
        <h2 className="text-xl font-semibold text-slate-900">
          Choose your role
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(paths.data ?? []).map((path) => (
            <TrackCard
              key={path.slug}
              title={path.title}
              description={path.description}
              unlocked
              meta={`${path.competencies.length} competencies`}
              to={`/paths/${path.slug}`}
            />
          ))}
        </div>
      </section>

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
                  : 'Soft-locked'
              }
              to={`/learn/${track.slug}`}
            />
          ))}
          <TrackCard
            title="Metrics dictionary"
            description="Definitions, formulas, pitfalls, and runnable SQL against edu datasets."
            unlocked
            meta="Browse metrics"
            to="/metrics"
          />
          <TrackCard
            title="Notebooks"
            description="Kaggle-style notebooks mixing SQL and Python on edu datasets."
            unlocked
            meta="Open notebooks"
            to="/notebooks"
          />
          <TrackCard
            title="Dataset uploads"
            description="Load your own CSV into a private sandbox schema for playground queries."
            unlocked
            meta="Bring your data"
            to="/uploads"
          />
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

  if (to) {
    return (
      <Link
        to={to}
        className={[
          'block rounded-xl border p-5 shadow-sm transition hover:border-teal-300 hover:shadow-md',
          unlocked
            ? 'border-slate-200 bg-white/90'
            : 'border-amber-200/80 bg-amber-50/50',
        ].join(' ')}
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
