import { useQuery } from "@tanstack/react-query";
import { TrackCard } from "../components/TrackCard";
import { api } from "../lib/api";

export function DashboardPage() {
  const tracks = useQuery({
    queryKey: ["curriculum", "tracks"],
    queryFn: api.listTracks,
  });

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
