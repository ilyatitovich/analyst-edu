import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageTitle } from '../components/PageTitle';
import { ApiError, api } from '../lib/api';

export function PathBlockPage() {
  const { slug = '', blockSlug = '' } = useParams();
  const queryClient = useQueryClient();
  const block = useQuery({
    queryKey: ['paths', slug, 'blocks', blockSlug],
    queryFn: () => api.getPathBlock(slug, blockSlug),
    enabled: Boolean(slug && blockSlug),
  });

  const publish = useMutation({
    mutationFn: (taskId: string) =>
      api.publishPortfolio({
        pathSlug: slug,
        taskId,
        summary: `Completed as part of the ${slug} career track.`,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['paths', slug, 'blocks', blockSlug],
      });
      void queryClient.invalidateQueries({ queryKey: ['paths', slug] });
    },
  });

  if (block.isLoading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10">
        <p className="text-slate-500">Loading block…</p>
      </main>
    );
  }

  if (block.isError || !block.data) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10">
        <p className="text-rose-700">
          {block.error instanceof ApiError
            ? block.error.message
            : 'Block not found'}
        </p>
      </main>
    );
  }

  const data = block.data;
  const locked = data.status === 'locked';

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageTitle title={data.title} />
      <p className="text-sm text-slate-500">
        <Link to={`/paths/${data.pathSlug}`} className="hover:underline">
          {data.pathTitle}
        </Link>
        <span className="mx-2">/</span>
        Block {data.order}
      </p>
      <h1 className="mt-2 text-3xl font-semibold text-slate-900">{data.title}</h1>
      <p className="mt-2 max-w-2xl text-slate-600">{data.description}</p>
      <p className="mt-2 text-sm text-slate-500">
        Status: {data.status}
        {data.competency ? ` · ${data.competency}` : ''}
      </p>

      {locked ? (
        <p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          This block is locked. Pass the previous block exit test (or publish
          required portfolio cases) to continue.
        </p>
      ) : null}

      {data.skills.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-xl font-semibold text-slate-900">Skills</h2>
          <p className="mt-1 text-sm text-slate-600">
            Master these skills, then take the block exit test.
          </p>
          <ul className="mt-4 space-y-2">
            {data.skills.map((skill) => {
              const skillTo = skill.trackSlug
                ? `/learn/${skill.trackSlug}/${skill.slug}`
                : undefined;
              return (
                <li
                  key={skill.slug}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
                >
                  <div>
                    {skillTo ? (
                      <Link
                        to={skillTo}
                        className="font-medium text-slate-900 hover:text-teal-800 hover:underline"
                      >
                        {skill.title}
                      </Link>
                    ) : (
                      <p className="font-medium text-slate-900">{skill.title}</p>
                    )}
                    <p className="text-xs text-slate-500">
                      {skill.solvedKataCount}/{skill.taskCount} solved
                      {skill.mastered
                        ? ' · mastered'
                        : ` · mastery after ${skill.masteryKataCount} (+1 hard)`}
                    </p>
                  </div>
                  {skillTo ? (
                    <Link
                      to={skillTo}
                      className="text-sm font-medium text-teal-700 hover:underline"
                    >
                      Open skill
                    </Link>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {(data.portfolioTaskSlugs?.length ?? 0) > 0 ? (
        <section className="mt-10">
          <h2 className="text-xl font-semibold text-slate-900">
            Portfolio cases
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Complete each case, then publish it to your profile (
            {data.portfolioCompleted}/{data.portfolioTotal}).
          </p>
          <ul className="mt-4 space-y-2">
            {data.portfolioTaskSlugs.map((taskId) => (
              <li
                key={taskId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
              >
                <p className="font-medium text-slate-900">{taskId}</p>
                <div className="flex items-center gap-3">
                  <Link
                    to={`/tasks/${taskId}`}
                    className="text-sm font-medium text-teal-700 hover:underline"
                  >
                    Open
                  </Link>
                  <button
                    type="button"
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-50"
                    disabled={locked || publish.isPending}
                    onClick={() => publish.mutate(taskId)}
                  >
                    Publish
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {publish.isError ? (
            <p className="mt-2 text-sm text-rose-700">
              {publish.error instanceof ApiError
                ? publish.error.message
                : 'Publish failed'}
            </p>
          ) : null}
          {publish.isSuccess ? (
            <p className="mt-2 text-sm text-emerald-700">
              Published to your profile.
            </p>
          ) : null}
        </section>
      ) : null}

      {data.assessmentTaskSlug ? (
        <section className="mt-10 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-xl font-semibold text-slate-900">
            Block exit test
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Pass with at least 70% to unlock the next block. Failed attempts
            highlight missed questions so you can review and retry.
          </p>
          {data.assessmentPassed ? (
            <p className="mt-3 text-sm font-medium text-emerald-800">
              Passed
              {data.assessmentScore != null
                ? ` (${Math.round(data.assessmentScore * 100)}%)`
                : ''}
            </p>
          ) : data.assessmentUnlocked ? (
            <Link
              to={`/tasks/${data.assessmentTaskSlug}`}
              className="mt-4 inline-flex rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              Take block test
            </Link>
          ) : (
            <p className="mt-3 text-sm text-amber-800">
              Unlock the test by mastering the skills
              {data.portfolioTotal
                ? ' and publishing portfolio cases'
                : ''}
              .
            </p>
          )}
        </section>
      ) : null}

      {data.lastMistakes && data.lastMistakes.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">
            Last attempt — review mistakes
          </h2>
          <ul className="mt-3 space-y-2">
            {data.lastMistakes.map((m) => (
              <li
                key={m.taskId}
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900"
              >
                Missed:{' '}
                <Link
                  to={`/tasks/${m.taskId}`}
                  className="font-medium underline"
                >
                  {m.taskId}
                </Link>
                {m.tags?.length ? ` · ${m.tags.join(', ')}` : ''}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-10 flex flex-wrap gap-4 text-sm">
        {data.previousBlockSlug ? (
          <Link
            to={`/paths/${data.pathSlug}/blocks/${data.previousBlockSlug}`}
            className="text-teal-700 hover:underline"
          >
            ← Previous block
          </Link>
        ) : null}
        {data.nextBlockSlug && data.status === 'passed' ? (
          <Link
            to={`/paths/${data.pathSlug}/blocks/${data.nextBlockSlug}`}
            className="text-teal-700 hover:underline"
          >
            Next block →
          </Link>
        ) : null}
      </div>
    </main>
  );
}
