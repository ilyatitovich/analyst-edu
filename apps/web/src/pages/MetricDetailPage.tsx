import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { PageTitle } from '../components/PageTitle';
import { ApiError, api } from '../lib/api';

export function MetricDetailPage() {
  const { slug = '' } = useParams();
  const metric = useQuery({
    queryKey: ['metrics', 'detail', slug],
    queryFn: () => api.getMetric(slug),
    enabled: Boolean(slug),
  });

  const [dialect, setDialect] = useState<'postgres' | 'clickhouse'>('postgres');

  const dialects = useMemo(
    () => metric.data?.dialects ?? [],
    [metric.data?.dialects],
  );

  const activeDialect = useMemo(() => {
    if (dialects.includes(dialect)) {
      return dialect;
    }
    if (dialects.includes('postgres')) {
      return 'postgres' as const;
    }
    if (dialects.includes('clickhouse')) {
      return 'clickhouse' as const;
    }
    return (dialects[0] as 'postgres' | 'clickhouse' | undefined) ?? 'postgres';
  }, [dialect, dialects]);

  const sql =
    metric.data?.sqlByDialect[activeDialect] ??
    Object.values(metric.data?.sqlByDialect ?? {})[0] ??
    '';

  if (metric.isLoading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <p className="text-slate-500">Loading metric…</p>
      </main>
    );
  }

  if (metric.isError || !metric.data) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <p className="text-rose-700">
          {metric.error instanceof ApiError
            ? metric.error.message
            : 'Metric not found.'}
        </p>
        <Link to="/metrics" className="mt-4 inline-block text-teal-700 hover:underline">
          Back to metrics
        </Link>
      </main>
    );
  }

  const data = metric.data;
  const playgroundTo = `/playground?metric=${encodeURIComponent(data.slug)}&dialect=${encodeURIComponent(activeDialect)}&dataset=${encodeURIComponent(data.dataset)}`;

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageTitle title={data.title} />
      <p className="text-sm font-medium text-teal-700">
        <Link to="/metrics" className="hover:underline">
          Metrics
        </Link>
        <span aria-hidden="true"> / </span>
        {data.domain.title}
      </p>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            {data.title}
          </h1>
          <p className="mt-2 text-slate-600">{data.definition}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            to={playgroundTo}
            className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            Open in editor
          </Link>
          <Link
            to="/notebooks"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Open in notebook
          </Link>
        </div>
      </div>

      {data.tags.length > 0 || (data.roles?.length ?? 0) > 0 ? (
        <p className="mt-4 flex flex-wrap gap-1.5">
          {(data.roles ?? []).map((value) => (
            <span
              key={`role-${value}`}
              className="rounded bg-teal-50 px-2 py-0.5 text-xs text-teal-800"
            >
              {value}
            </span>
          ))}
          {data.tags.map((value) => (
            <span
              key={value}
              className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
            >
              {value}
            </span>
          ))}
        </p>
      ) : null}

      {(data.parentSlug || (data.childrenSlugs?.length ?? 0) > 0) ? (
        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900">Metric tree</h2>
          <div className="mt-2 flex flex-wrap gap-3 text-sm">
            {data.parentSlug ? (
              <Link
                to={`/metrics/${data.parentSlug}`}
                className="text-teal-700 hover:underline"
              >
                Parent: {data.parentSlug}
              </Link>
            ) : null}
            {(data.childrenSlugs ?? []).map((child) => (
              <Link
                key={child}
                to={`/metrics/${child}`}
                className="text-teal-700 hover:underline"
              >
                Child: {child}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {(data.interviewQuestions?.length ?? 0) > 0 ? (
        <section className="mt-6">
          <h2 className="text-lg font-semibold text-slate-900">
            Interview questions
          </h2>
          <ul className="mt-3 list-disc space-y-2 ps-5 text-sm text-slate-700">
            {data.interviewQuestions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-slate-900">Formula</h2>
        <pre className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-slate-900 px-4 py-3 font-mono text-sm text-teal-100">
          {data.formula || '—'}
        </pre>
      </section>

      {data.interpretation ? (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">Interpretation</h2>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
            {data.interpretation}
          </p>
        </section>
      ) : null}

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-slate-900">Pitfalls</h2>
        {data.pitfalls.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No pitfalls listed.</p>
        ) : (
          <ul className="mt-3 list-disc space-y-2 ps-5 text-sm text-slate-700">
            {data.pitfalls.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Runnable SQL</h2>
            <p className="mt-1 text-sm text-slate-500">
              Dataset: {data.dataset}
            </p>
          </div>
          {dialects.length > 1 ? (
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-slate-700">Dialect</span>
              <select
                value={activeDialect}
                onChange={(event) =>
                  setDialect(event.target.value as 'postgres' | 'clickhouse')
                }
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5"
              >
                {dialects.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>
        <pre className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 font-mono text-sm text-slate-800">
          {sql || 'No SQL for this dialect.'}
        </pre>
      </section>

      {data.related.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">Related metrics</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {data.related.map((related) => (
              <li key={related.slug}>
                <Link
                  to={`/metrics/${related.slug}`}
                  className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-teal-800 hover:border-teal-300"
                >
                  {related.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {data.tasks.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">Practice tasks</h2>
          <ul className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {data.tasks.map((task) => (
              <li key={task.id}>
                <Link
                  to={`/tasks/${task.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-teal-50/50"
                >
                  <span className="font-medium text-slate-900">{task.title}</span>
                  <span className="text-xs text-slate-500">
                    {task.skillSlug} · rank {task.difficulty}/5
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
