import { useMemo, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useRovingFocus } from '../hooks/useRovingFocus';
import { useCommand, usePageScopes } from '../keyboard';
import { ApiError, api } from '../lib/api';
import { Kbd } from '../components/Kbd';

function setOrDelete(
  params: URLSearchParams,
  key: string,
  value: string,
): URLSearchParams {
  const next = new URLSearchParams(params);
  if (value) next.set(key, value);
  else next.delete(key);
  return next;
}

export function MetricsListPage() {
  usePageScopes(['metrics', 'list']);
  const navigate = useNavigate();
  const searchRef = useRef<HTMLInputElement>(null);
  const [params, setParams] = useSearchParams();
  const domain = params.get('domain') ?? '';
  const q = params.get('q') ?? '';
  const tag = params.get('tag') ?? '';

  const domains = useQuery({
    queryKey: ['metrics', 'domains'],
    queryFn: api.listMetricDomains,
  });

  const metrics = useQuery({
    queryKey: ['metrics', 'list', domain, q, tag],
    queryFn: () =>
      api.listMetrics({
        domain: domain || undefined,
        q: q.trim() || undefined,
        tag: tag || undefined,
      }),
  });

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const metric of metrics.data ?? []) {
      for (const value of metric.tags) {
        set.add(value);
      }
    }
    return [...set].sort();
  }, [metrics.data]);

  const list = metrics.data ?? [];

  const roving = useRovingFocus({
    count: list.length,
    onActivate: (index) => {
      const metric = list[index];
      if (metric) void navigate(`/metrics/${metric.slug}`);
    },
  });

  useCommand('metrics.focusSearch', () => {
    searchRef.current?.focus();
    searchRef.current?.select();
  });

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <p className="text-sm font-semibold tracking-[0.2em] text-teal-700 uppercase">
        Dictionary
      </p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight text-slate-900">
        Metrics
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-slate-600">
        Definitions, formulas, pitfalls, and runnable SQL against the edu
        datasets. Open any metric in the playground to explore it. Press{' '}
        <Kbd commandId="metrics.focusSearch" /> to focus search.
      </p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="flex min-w-[12rem] flex-1 flex-col gap-1 text-sm">
          <span className="font-medium text-slate-700">Search</span>
          <input
            ref={searchRef}
            type="search"
            value={q}
            onChange={(event) => {
              setParams(setOrDelete(params, 'q', event.target.value), {
                replace: true,
              });
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown' && list.length > 0) {
                event.preventDefault();
                roving.setActiveIndex(0);
                // Focus first list item after state update
                requestAnimationFrame(() => {
                  const first = document.querySelector<HTMLElement>(
                    '[data-metric-row="0"]',
                  );
                  first?.focus();
                });
              }
            }}
            placeholder="DAU, churn, retention…"
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
          />
        </label>
        <label className="flex min-w-[10rem] flex-col gap-1 text-sm">
          <span className="font-medium text-slate-700">Domain</span>
          <select
            value={domain}
            onChange={(event) => {
              setParams(setOrDelete(params, 'domain', event.target.value), {
                replace: true,
              });
            }}
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
          >
            <option value="">All domains</option>
            {(domains.data ?? []).map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.title} ({item.metricCount})
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-[10rem] flex-col gap-1 text-sm">
          <span className="font-medium text-slate-700">Tag</span>
          <select
            value={tag}
            onChange={(event) => {
              setParams(setOrDelete(params, 'tag', event.target.value), {
                replace: true,
              });
            }}
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
          >
            <option value="">All tags</option>
            {allTags.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
      </div>

      {metrics.isError ? (
        <p className="mt-6 text-sm text-rose-700">
          {metrics.error instanceof ApiError
            ? metrics.error.message
            : 'Could not load metrics.'}
        </p>
      ) : null}

      <ul
        className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white/90"
        role="listbox"
        aria-label="Metrics"
      >
        {metrics.isLoading ? (
          <li className="px-5 py-8 text-sm text-slate-500">Loading metrics…</li>
        ) : list.length === 0 ? (
          <li className="px-5 py-8 text-sm text-slate-500">
            No metrics match these filters. Sync content or clear search.
          </li>
        ) : (
          list.map((metric, index) => {
            const props = roving.getItemProps(index);
            return (
              <li key={metric.slug} role="none">
                <Link
                  {...props}
                  data-metric-row={index}
                  role="option"
                  aria-selected={roving.activeIndex === index}
                  to={`/metrics/${metric.slug}`}
                  className="block px-5 py-4 transition hover:bg-teal-50/60 outline-none"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-lg font-semibold text-slate-900">
                      {metric.title}
                    </h2>
                    <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                      {metric.domain.title} · {metric.dataset}
                    </p>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                    {metric.definition}
                  </p>
                  {metric.tags.length > 0 ? (
                    <p className="mt-2 flex flex-wrap gap-1.5">
                      {metric.tags.map((value) => (
                        <span
                          key={value}
                          className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                        >
                          {value}
                        </span>
                      ))}
                    </p>
                  ) : null}
                </Link>
              </li>
            );
          })
        )}
      </ul>
    </main>
  );
}
