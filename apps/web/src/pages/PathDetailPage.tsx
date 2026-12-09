import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageTitle } from '../components/PageTitle';
import { ApiError, api } from '../lib/api';

export function PathDetailPage() {
  const { slug = '' } = useParams();
  const queryClient = useQueryClient();
  const path = useQuery({
    queryKey: ['paths', slug],
    queryFn: () => api.getPath(slug),
    enabled: Boolean(slug),
  });
  const readiness = useQuery({
    queryKey: ['paths', slug, 'readiness'],
    queryFn: () => api.getPathReadiness(slug),
    enabled: Boolean(slug),
    retry: false,
  });
  const enroll = useMutation({
    mutationFn: () => api.enrollPath(slug),
    onSuccess: (data) => {
      queryClient.setQueryData(['paths', slug], data);
      void queryClient.invalidateQueries({ queryKey: ['paths'] });
      void queryClient.invalidateQueries({ queryKey: ['journeys'] });
    },
  });
  const focus = useMutation({
    mutationFn: () => api.updatePathEnrollment(slug, { focus: true }),
    onSuccess: (data) => {
      queryClient.setQueryData(['paths', slug], data);
      void queryClient.invalidateQueries({ queryKey: ['journeys'] });
    },
  });
  const pause = useMutation({
    mutationFn: () => api.pausePath(slug),
    onSuccess: (data) => {
      queryClient.setQueryData(['paths', slug], data);
      void queryClient.invalidateQueries({ queryKey: ['journeys'] });
    },
  });

  if (path.isLoading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10">
        <p className="text-slate-500">Loading path…</p>
      </main>
    );
  }

  if (path.isError || !path.data) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10">
        <p className="text-rose-700">
          {path.error instanceof ApiError
            ? path.error.message
            : 'Path not found'}
        </p>
      </main>
    );
  }

  const data = path.data;
  const ready = readiness.data;
  const hasBlocks = data.hasBlocks ?? (data.blocks?.length ?? 0) > 0;
  const enrollment = data.enrollment;
  const requiresDomain = Boolean(data.requiresDomain);
  const continueBlock =
    data.blocks?.find(
      (b) => b.status === 'in_progress' || b.status === 'available',
    ) ?? data.blocks?.[0];

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageTitle title={data.title} />
      <p className="text-sm font-semibold tracking-[0.2em] text-teal-700 uppercase">
        <Link to="/paths" className="hover:underline">
          Career paths
        </Link>
      </p>
      <h1 className="mt-2 text-4xl font-semibold text-slate-900">{data.title}</h1>
      <p className="mt-2 max-w-2xl text-slate-600">{data.description}</p>

      {enrollment?.domainTitle ? (
        <p className="mt-3 inline-flex items-center rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-sm font-medium text-teal-900">
          Domain: {enrollment.domainTitle}
          {enrollment.experienceLevel
            ? ` · ${enrollment.experienceLevel}`
            : ''}
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {hasBlocks && !enrollment ? (
          ready === undefined && readiness.isError ? (
            <Link
              to="/login"
              className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              Log in to start track
            </Link>
          ) : requiresDomain ? (
            <Link
              to={`/paths/${data.slug}/onboarding`}
              className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              Personalize &amp; start
            </Link>
          ) : (
            <button
              type="button"
              className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
              disabled={enroll.isPending}
              onClick={() => enroll.mutate()}
            >
              {enroll.isPending ? 'Starting…' : 'Start track'}
            </button>
          )
        ) : null}
        {hasBlocks && enrollment && continueBlock ? (
          <Link
            to={`/paths/${data.slug}/blocks/${continueBlock.slug}`}
            className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            {enrollment.status === 'completed' ? 'Review track' : 'Continue'}
          </Link>
        ) : null}
        {enrollment && requiresDomain ? (
          <Link
            to={`/paths/${data.slug}/onboarding`}
            className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Change specialization
          </Link>
        ) : null}
        {enrollment && enrollment.status !== 'paused' ? (
          <button
            type="button"
            className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            disabled={pause.isPending}
            onClick={() => pause.mutate()}
          >
            Pause
          </button>
        ) : null}
        {enrollment ? (
          <button
            type="button"
            className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            disabled={focus.isPending}
            onClick={() => focus.mutate()}
          >
            Focus this journey
          </button>
        ) : null}
        {enroll.isError ? (
          <p className="text-sm text-rose-700">
            {enroll.error instanceof ApiError
              ? enroll.error.message
              : 'Could not start track — log in first?'}
          </p>
        ) : null}
        {enrollment ? (
          <p className="text-sm text-slate-600">
            Status: {enrollment.status}
            {enrollment.currentBlockSlug
              ? ` · current: ${enrollment.currentBlockSlug}`
              : ''}
          </p>
        ) : null}
      </div>

      {ready ? (
        <section className="mt-8 rounded-xl border border-teal-200 bg-teal-50/70 p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium tracking-wide text-teal-800 uppercase">
                Readiness
              </p>
              <p className="mt-1 text-3xl font-semibold text-teal-900">
                {Math.round(ready.overall * 100)}%
              </p>
              {ready.weakestCompetency ? (
                <p className="mt-1 text-sm text-teal-800">
                  Weakest: {ready.weakestCompetency}
                </p>
              ) : null}
            </div>
            {ready.nextTaskId ? (
              <Link
                to={`/tasks/${ready.nextTaskId}`}
                className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
              >
                Next recommended task
              </Link>
            ) : null}
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,220px)_1fr]">
            <ReadinessRadar competencies={ready.competencies} />
            <div className="grid gap-3 sm:grid-cols-2">
              {ready.competencies.map((c) => (
                <div
                  key={c.slug}
                  className="rounded-lg border border-teal-100 bg-white px-3 py-2"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-800">{c.title}</span>
                    <span className="text-slate-500">
                      {Math.round(c.score * 100)}%
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-teal-600"
                      style={{ width: `${Math.round(c.score * 100)}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {c.solved}/{c.total} · weight {Math.round(c.weight * 100)}%
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <p className="mt-6 text-sm text-slate-500">
          Log in to see your readiness score for this role.
        </p>
      )}

      {hasBlocks ? (
        <section className="mt-10">
          <h2 className="text-xl font-semibold text-slate-900">Blocks</h2>
          <p className="mt-1 text-sm text-slate-600">
            Complete each block, then pass the exit test (≥70%) to unlock the
            next.
          </p>
          <ol className="mt-4 space-y-3">
            {data.blocks.map((block) => {
              const locked = block.status === 'locked' && Boolean(enrollment);
              return (
                <li
                  key={block.slug}
                  className={[
                    'flex items-center justify-between gap-3 rounded-xl border px-4 py-3',
                    block.status === 'passed'
                      ? 'border-emerald-200 bg-emerald-50/60'
                      : block.status === 'in_progress'
                        ? 'border-teal-200 bg-teal-50/50'
                        : 'border-slate-200 bg-white',
                    locked ? 'opacity-60' : '',
                  ].join(' ')}
                >
                  <div>
                    <p className="font-medium text-slate-900">
                      {block.order}. {block.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {block.status}
                      {block.skillsTotal
                        ? ` · ${block.skillsMastered}/${block.skillsTotal} skills`
                        : ''}
                      {block.portfolioTotal
                        ? ` · portfolio ${block.portfolioCompleted ?? 0}/${block.portfolioTotal}`
                        : ''}
                      {block.competency ? ` · ${block.competency}` : ''}
                    </p>
                    <p className="mt-1 max-w-xl text-sm text-slate-600">
                      {block.description}
                    </p>
                  </div>
                  {locked ? (
                    <span className="text-sm text-slate-500">Locked</span>
                  ) : (
                    <Link
                      to={`/paths/${data.slug}/blocks/${block.slug}`}
                      className="text-sm font-medium text-teal-700 hover:underline"
                    >
                      Open
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      ) : (
        <section className="mt-10">
          <h2 className="text-xl font-semibold text-slate-900">Roadmap</h2>
          <p className="mt-1 text-sm text-slate-600">
            Flat roadmap (block track not synced for this role yet).
          </p>
          <ol className="mt-4 space-y-3">
            {data.items.map((item) => (
              <li
                key={`${item.kind}-${item.ref}-${item.order}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
              >
                <div>
                  <p className="font-medium text-slate-900">{item.title}</p>
                  <p className="text-xs text-slate-500">
                    {item.kind}
                    {item.competency ? ` · ${item.competency}` : ''}
                    {item.completed ? ' · completed' : ''}
                  </p>
                </div>
                {item.kind === 'task' || item.taskId ? (
                  <Link
                    to={`/tasks/${item.ref}`}
                    className="text-sm font-medium text-teal-700 hover:underline"
                  >
                    {item.completed ? 'Review' : 'Open'}
                  </Link>
                ) : item.kind === 'skill' && item.trackSlug ? (
                  <Link
                    to={`/learn/${item.trackSlug}/${item.skillSlug ?? item.ref}`}
                    className="text-sm font-medium text-teal-700 hover:underline"
                  >
                    Skill
                  </Link>
                ) : null}
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  );
}

function ReadinessRadar({
  competencies,
}: {
  competencies: {
    slug: string;
    title: string;
    score: number;
  }[];
}) {
  const n = competencies.length;
  if (n < 3) return null;
  const cx = 100;
  const cy = 100;
  const r = 78;
  const points = competencies.map((c, i) => {
    const angle = -Math.PI / 2 + (i / n) * Math.PI * 2;
    const rr = r * Math.max(0, Math.min(1, c.score));
    return [cx + rr * Math.cos(angle), cy + rr * Math.sin(angle)] as const;
  });
  const ring = (scale: number) =>
    competencies
      .map((_, i) => {
        const angle = -Math.PI / 2 + (i / n) * Math.PI * 2;
        const x = cx + r * scale * Math.cos(angle);
        const y = cy + r * scale * Math.sin(angle);
        return `${x},${y}`;
      })
      .join(' ');

  return (
    <svg
      viewBox="0 0 200 200"
      className="mx-auto h-52 w-52 text-teal-700"
      role="img"
      aria-label="Readiness radar"
    >
      {[0.25, 0.5, 0.75, 1].map((scale) => (
        <polygon
          key={scale}
          points={ring(scale)}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.2}
        />
      ))}
      {competencies.map((c, i) => {
        const angle = -Math.PI / 2 + (i / n) * Math.PI * 2;
        const x = cx + r * Math.cos(angle);
        const y = cy + r * Math.sin(angle);
        return (
          <g key={c.slug}>
            <line
              x1={cx}
              y1={cy}
              x2={x}
              y2={y}
              stroke="currentColor"
              strokeOpacity={0.25}
            />
            <text
              x={cx + (r + 14) * Math.cos(angle)}
              y={cy + (r + 14) * Math.sin(angle)}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-slate-600"
              fontSize="8"
            >
              {c.title.split(' ')[0]}
            </text>
          </g>
        );
      })}
      <polygon
        points={points.map(([x, y]) => `${x},${y}`).join(' ')}
        fill="currentColor"
        fillOpacity={0.25}
        stroke="currentColor"
        strokeWidth={2}
      />
    </svg>
  );
}
