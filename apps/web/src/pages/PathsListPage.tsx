import { useQuery } from "@tanstack/react-query";
import { TrackCard } from "../components/TrackCard";
import { ApiError, api } from "../lib/api";

export function PathsListPage() {
  const paths = useQuery({
    queryKey: ["paths"],
    queryFn: api.listPaths,
  });

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <p className="text-sm font-semibold tracking-[0.2em] text-teal-700 uppercase">
        Career paths
      </p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight text-[var(--ds-gray-1000)] sm:text-5xl sm:leading-[1.1]">
        Choose your role
      </h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--ds-gray-900)]">
        Pick a role track — block curriculum, exit exams, portfolio cases, and a
        capstone mock. Product Analyst onboarding adds an industry deep-dive
        (GameDev, E-commerce, or iGaming). You can start another path anytime.
      </p>

      <section className="mt-10">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(paths.data ?? []).map((path) => (
            <TrackCard
              key={path.slug}
              title={path.title}
              description={path.description}
              unlocked
              meta={
                path.hasBlocks
                  ? `${path.competencies.length} competencies · full track`
                  : `${path.competencies.length} competencies · roadmap`
              }
              to={`/paths/${path.slug}`}
            />
          ))}
        </div>
        {paths.isError ? (
          <p className="mt-4 text-sm text-rose-700">
            {paths.error instanceof ApiError
              ? paths.error.message
              : "Could not load career paths. Is the API running?"}
          </p>
        ) : null}
      </section>
    </main>
  );
}
