import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { TrackCard } from "../components/TrackCard";
import { ApiError, api } from "../lib/api";

export function DashboardPage() {
  const tracks = useQuery({
    queryKey: ["curriculum", "tracks"],
    queryFn: api.listTracks,
  });
  const me = useQuery({
    queryKey: ["auth", "me"],
    queryFn: api.me,
    retry: false,
  });
  const progress = useQuery({
    queryKey: ["progress", "me"],
    queryFn: api.progress,
    enabled: Boolean(me.data),
    retry: false,
  });

  const loggedIn =
    !(me.isError && me.error instanceof ApiError && me.error.status === 401) &&
    Boolean(me.data);

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <h1 className="mt-3 max-w-2xl text-4xl font-semibold tracking-[-0.04em] text-[var(--ds-gray-1000)] sm:text-5xl sm:leading-[1.1]">
        Prepare for analyst interviews end to end.
      </h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--ds-gray-900)]">
        SQL, Python, visualisation, statistics, and role paths — with sandboxed
        datasets, automatic checks, notebooks, and readiness scores for Product,
        BI, Data, Marketing, and Finance interviews.
      </p>

      {loggedIn && progress.data ? (
        <section className="mt-8 flex flex-wrap items-center gap-4 rounded-xl border border-[var(--ds-border-color)] bg-[var(--ds-background-100)] px-5 py-4 shadow-[var(--ds-shadow-sm)]">
          <div>
            <p className="text-xs font-medium tracking-wide text-[var(--ds-gray-900)] uppercase">
              Continue
            </p>
            <p className="mt-1 text-[var(--ds-gray-1000)]">
              {progress.data.rank} · {progress.data.xp} XP ·{" "}
              {progress.data.streakDays}-day streak
            </p>
          </div>
          {progress.data.continueTaskId ? (
            <Link
              to={`/tasks/${progress.data.continueTaskId}`}
              className="btn-primary btn-sm"
            >
              Resume task
            </Link>
          ) : (
            <Link to="/learn/sql" className="btn-primary btn-sm">
              Open skill tree
            </Link>
          )}
        </section>
      ) : null}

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
                track.unlocked ? `${track.skillCount} skills` : "Soft-locked"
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
            title="Cheat sheets"
            description="Dense SQL, Python, stats, and spreadsheet formulas for interviews."
            unlocked
            meta="Quick reference"
            to="/cheatsheets"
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
