import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { TrackCard } from '../components/TrackCard';
import { ApiError, api } from '../lib/api';

export function DashboardPage() {
  const queryClient = useQueryClient();
  const tracks = useQuery({
    queryKey: ['curriculum', 'tracks'],
    queryFn: api.listTracks,
  });
  const journeys = useQuery({
    queryKey: ['journeys'],
    queryFn: api.listJourneys,
    retry: false,
  });

  const focus = useMutation({
    mutationFn: (pathSlug: string) =>
      api.updatePathEnrollment(pathSlug, { focus: true }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['journeys'] });
    },
  });

  const focused =
    journeys.data?.find((j) => j.focused) ?? journeys.data?.[0] ?? null;
  const others =
    journeys.data?.filter((j) => j.pathSlug !== focused?.pathSlug) ?? [];

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <h1 className="mt-3 max-w-2xl text-4xl font-semibold tracking-[-0.04em] text-(--ds-gray-1000) sm:text-5xl sm:leading-[1.1]">
        Prepare for analyst interviews end to end.
      </h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-(--ds-gray-900)">
        SQL, Python, visualisation, statistics, and role paths — with sandboxed
        datasets, automatic checks, notebooks, and readiness scores for Product,
        BI, Data, Marketing, and Finance interviews.
      </p>

      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-[var(--ds-gray-1000)]">
              Your journeys
            </h2>
            <p className="mt-1 text-sm text-[var(--ds-gray-900)]">
              Continue a focused career path or start another anytime.
            </p>
          </div>
          <Link
            to="/paths"
            className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            Start another career path
          </Link>
        </div>

        {journeys.isError ? (
          <p className="mt-4 text-sm text-slate-600">
            {journeys.error instanceof ApiError &&
            journeys.error.status === 401
              ? 'Log in to see your career journeys.'
              : 'Could not load journeys.'}{' '}
            <Link to="/paths" className="font-medium text-teal-700 hover:underline">
              Browse career paths
            </Link>
          </p>
        ) : null}

        {!journeys.isError && focused ? (
          <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50/70 p-5">
            <p className="text-xs font-medium tracking-wide text-teal-800 uppercase">
              Focused journey
            </p>
            <p className="mt-1 text-2xl font-semibold text-teal-950">
              {focused.pathTitle}
              {focused.domainTitle ? ` · ${focused.domainTitle}` : ''}
            </p>
            <p className="mt-1 text-sm text-teal-900">
              Status: {focused.status}
              {focused.currentBlockSlug
                ? ` · ${focused.currentBlockSlug}`
                : ''}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {focused.continueBlockSlug ? (
                <Link
                  to={`/paths/${focused.pathSlug}/blocks/${focused.continueBlockSlug}`}
                  className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
                >
                  Continue
                </Link>
              ) : (
                <Link
                  to={`/paths/${focused.pathSlug}`}
                  className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
                >
                  Open path
                </Link>
              )}
              {focused.nextTaskId ? (
                <Link
                  to={`/tasks/${focused.nextTaskId}`}
                  className="rounded-md border border-teal-300 bg-white px-4 py-2 text-sm font-medium text-teal-900 hover:bg-teal-50"
                >
                  Next task
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}

        {!journeys.isError && !focused && !journeys.isLoading ? (
          <p className="mt-4 text-sm text-slate-600">
            No journeys yet.{' '}
            <Link
              to="/paths"
              className="font-medium text-teal-700 hover:underline"
            >
              Choose a career path
            </Link>{' '}
            to begin onboarding.
          </p>
        ) : null}

        {others.length > 0 ? (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {others.map((journey) => (
              <li
                key={journey.pathSlug}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3"
              >
                <p className="font-medium text-slate-900">
                  {journey.pathTitle}
                  {journey.domainTitle ? ` · ${journey.domainTitle}` : ''}
                </p>
                <p className="text-xs text-slate-500">{journey.status}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    to={`/paths/${journey.pathSlug}`}
                    className="text-sm font-medium text-teal-700 hover:underline"
                  >
                    Open
                  </Link>
                  <button
                    type="button"
                    className="text-sm font-medium text-slate-700 hover:underline disabled:opacity-50"
                    disabled={focus.isPending}
                    onClick={() => focus.mutate(journey.pathSlug)}
                  >
                    Set focus
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold tracking-tight text-[var(--ds-gray-1000)]">
          Tracks
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(tracks.data ?? []).map((track) => (
            <TrackCard
              key={track.slug}
              title={track.title}
              description={track.description}
              unlocked={track.unlocked}
              meta={
                track.unlocked ? `${track.skillCount} skills` : 'Soft-locked'
              }
              to={`/learn/${track.slug}`}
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
