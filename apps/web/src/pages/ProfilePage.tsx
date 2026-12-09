import { Link, useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PageTitle } from '../components/PageTitle';
import { ApiError, api } from '../lib/api';
import { ActivityHeatmap } from '../components/profile/ActivityHeatmap';
import { LanguagesPanel } from '../components/profile/LanguagesPanel';
import { RecentSolves } from '../components/profile/RecentSolves';
import { SkillMasteryList } from '../components/profile/SkillMasteryList';
import { SolvedByDifficulty } from '../components/profile/SolvedByDifficulty';

export function ProfilePage() {
  const { username = '' } = useParams();
  const queryClient = useQueryClient();
  const profile = useQuery({
    queryKey: ['profiles', username],
    queryFn: () => api.getProfile(username),
    enabled: Boolean(username),
    retry: false,
  });
  const isOwner = Boolean(profile.data?.user.isOwner);
  const progress = useQuery({
    queryKey: ['progress', 'me'],
    queryFn: api.progress,
    enabled: isOwner,
    retry: false,
  });

  function handleLogout() {
    void api.logout().then(() => {
      void queryClient.invalidateQueries({ queryKey: ['auth'] });
      void queryClient.invalidateQueries({ queryKey: ['progress'] });
      void queryClient.invalidateQueries({ queryKey: ['profiles', username] });
    });
  }

  if (profile.isLoading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <p className="text-sm text-[var(--ds-gray-900)]">Loading profile…</p>
      </main>
    );
  }

  if (profile.isError) {
    const notFound =
      profile.error instanceof ApiError && profile.error.status === 404;
    return (
      <main className="mx-auto max-w-lg px-4 py-16 sm:px-6">
        <h1 className="text-2xl font-semibold text-[var(--ds-gray-1000)]">
          {notFound ? 'Profile not found' : 'Could not load profile'}
        </h1>
        <p className="mt-2 text-[var(--ds-gray-900)]">
          {notFound
            ? 'This username does not exist or the profile is private.'
            : profile.error instanceof Error
              ? profile.error.message
              : 'Unknown error'}
        </p>
        <p className="mt-6">
          <Link to="/" className="font-medium text-teal-700 hover:underline">
            Back to dashboard
          </Link>
        </p>
      </main>
    );
  }

  const data = profile.data;
  if (!data) {
    return null;
  }
  const { user, rank, streak } = data;
  const xpProgress =
    rank.nextMinXp != null
      ? Math.min(
          1,
          (rank.xp - rank.currentMinXp) /
            Math.max(1, rank.nextMinXp - rank.currentMinXp),
        )
      : 1;

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageTitle title={user.displayName || user.username} />
      {isOwner && progress.data ? (
        <section className="mb-6 flex flex-wrap items-center gap-4 rounded-xl border border-[var(--ds-border-color)] bg-[var(--ds-background-100)] px-5 py-4 shadow-[var(--ds-shadow-sm)]">
          <div>
            <p className="text-xs font-medium tracking-wide text-[var(--ds-gray-900)] uppercase">
              Continue
            </p>
            <p className="mt-1 text-[var(--ds-gray-1000)]">
              {progress.data.rank} · {progress.data.xp} XP ·{' '}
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
      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="space-y-4">
          <section className="rounded-xl border border-[var(--ds-border-color)] bg-[var(--ds-background-100)] p-5 shadow-[var(--ds-shadow-sm)]">
            <div className="flex items-start gap-3">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt=""
                  className="size-16 rounded-full object-cover"
                />
              ) : (
                <div
                  className="grid size-16 place-items-center rounded-full bg-[var(--ds-gray-200)] text-xl font-semibold text-[var(--ds-gray-1000)]"
                  aria-hidden="true"
                >
                  {user.displayName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <h1 className="truncate text-xl font-semibold tracking-tight text-[var(--ds-gray-1000)]">
                  {user.displayName}
                </h1>
                <p className="text-sm text-[var(--ds-gray-900)]">
                  @{user.username}
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs text-[var(--ds-gray-900)]">
              Member since{' '}
              {new Date(user.memberSince).toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'short',
              })}
              {!user.isProfilePublic ? ' · Private' : null}
            </p>

            <div className="mt-5">
              <p className="text-xs font-medium tracking-wide text-[var(--ds-gray-900)] uppercase">
                Rank
              </p>
              <p className="mt-1 text-lg font-semibold text-[var(--ds-gray-1000)]">
                {rank.name}
              </p>
              <p className="text-sm text-[var(--ds-gray-900)]">
                {rank.xp} XP
                {rank.nextName
                  ? ` · ${rank.nextMinXp! - rank.xp} to ${rank.nextName}`
                  : ' · Max rank'}
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--ds-gray-200)]">
                <div
                  className="h-full rounded-full bg-[var(--ds-gray-1000)] transition-[width] duration-500"
                  style={{ width: `${Math.round(xpProgress * 100)}%` }}
                />
              </div>
            </div>

            <div className="mt-5 flex gap-4 text-sm">
              <div>
                <p className="text-xs font-medium tracking-wide text-[var(--ds-gray-900)] uppercase">
                  Streak
                </p>
                <p className="mt-0.5 font-semibold text-[var(--ds-gray-1000)]">
                  {streak.current}d
                </p>
              </div>
              <div>
                <p className="text-xs font-medium tracking-wide text-[var(--ds-gray-900)] uppercase">
                  Best
                </p>
                <p className="mt-0.5 font-semibold text-[var(--ds-gray-1000)]">
                  {streak.longest}d
                </p>
              </div>
            </div>

            {user.isOwner ? (
              <div className="mt-5 flex flex-wrap gap-2">
                <Link
                  to="/settings/profile"
                  className="btn-secondary btn-sm inline-flex"
                >
                  Edit profile
                </Link>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={handleLogout}
                >
                  Log out
                </button>
              </div>
            ) : null}
          </section>

          <LanguagesPanel languages={data.languages} />

          {data.topTags.length > 0 ? (
            <section className="rounded-xl border border-[var(--ds-border-color)] bg-[var(--ds-background-100)] p-5 shadow-[var(--ds-shadow-sm)]">
              <h2 className="text-lg font-semibold tracking-tight text-[var(--ds-gray-1000)]">
                Top tags
              </h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {data.topTags.map((tag) => (
                  <li
                    key={tag.tag}
                    className="rounded-full border border-[var(--ds-border-color)] bg-[var(--ds-background-200)] px-2.5 py-1 text-xs text-[var(--ds-gray-1000)]"
                  >
                    {tag.tag}{' '}
                    <span className="text-[var(--ds-gray-900)]">
                      {tag.solved}/{tag.total}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </aside>

        <div className="space-y-4">
          <SolvedByDifficulty
            rows={data.solvedByDifficulty}
            acceptanceRate={data.acceptanceRate}
          />
          <ActivityHeatmap
            days={data.activity.days}
            activeDays={data.activity.activeDays}
            totalSubmissions={data.activity.totalSubmissions}
            maxStreak={streak.longest}
          />
          {data.solvedByKind.length > 0 ? (
            <section className="rounded-xl border border-[var(--ds-border-color)] bg-[var(--ds-background-100)] p-5 shadow-[var(--ds-shadow-sm)]">
              <h2 className="text-lg font-semibold tracking-tight text-[var(--ds-gray-1000)]">
                By kind
              </h2>
              <ul className="mt-3 flex flex-wrap gap-3">
                {data.solvedByKind.map((row) => (
                  <li
                    key={row.kind}
                    className="rounded-lg border border-[var(--ds-border-color)] px-3 py-2 text-sm"
                  >
                    <span className="font-medium capitalize text-[var(--ds-gray-1000)]">
                      {row.kind}
                    </span>
                    <span className="ms-2 text-[var(--ds-gray-900)]">
                      {row.solved}/{row.total}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {(data.portfolio?.length ?? 0) > 0 ? (
            <section className="rounded-xl border border-[var(--ds-border-color)] bg-[var(--ds-background-100)] p-5 shadow-[var(--ds-shadow-sm)]">
              <h2 className="text-lg font-semibold tracking-tight text-[var(--ds-gray-1000)]">
                Portfolio
              </h2>
              <ul className="mt-3 space-y-3">
                {data.portfolio.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-lg border border-[var(--ds-border-color)] px-3 py-2"
                  >
                    <p className="font-medium text-[var(--ds-gray-1000)]">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs text-[var(--ds-gray-900)]">
                      {item.pathSlug} ·{' '}
                      <Link
                        to={`/tasks/${item.taskId}`}
                        className="text-teal-700 hover:underline"
                      >
                        {item.taskId}
                      </Link>
                      {item.notebookId ? (
                        <>
                          {' · '}
                          <Link
                            to={`/notebooks/${item.notebookId}`}
                            className="text-teal-700 hover:underline"
                          >
                            notebook
                          </Link>
                        </>
                      ) : null}
                    </p>
                    {item.summary ? (
                      <p className="mt-1 text-sm text-[var(--ds-gray-900)]">
                        {item.summary}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <div className="grid gap-4 lg:grid-cols-2">
            <SkillMasteryList skills={data.skills} />
            <RecentSolves solves={data.recentSolves} />
          </div>
        </div>
      </div>
    </main>
  );
}
