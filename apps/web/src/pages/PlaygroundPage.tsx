import { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import type { DatasetSlug, QueryResult } from '@analyst-edu/shared';
import { DialectDatasetPicker } from '../components/DialectDatasetPicker';
import { Kbd } from '../components/Kbd';
import { useAriaKeyshortcuts } from '../hooks/useAriaKeyshortcuts';
import { ResultsGrid } from '../components/ResultsGrid';
import { SchemaExplorer } from '../components/SchemaExplorer';
import { SqlEditor, type SqlEditorHandle } from '../components/SqlEditor';
import { useCommand, usePageScopes } from '../keyboard';
import { ApiError, api } from '../lib/api';

const DEFAULT_SQL = `-- Playground: explore any edu dataset
SELECT *
FROM users
LIMIT 20;
`;

function asDataset(value: string | null): DatasetSlug {
  if (
    value === 'ecommerce' ||
    value === 'saas' ||
    value === 'mobile_game' ||
    value === 'interview' ||
    value === 'ecommerce_v2' ||
    value === 'saas_v2' ||
    value === 'mobile_game_v2' ||
    value === 'interview_v2'
  ) {
    return value;
  }
  return 'ecommerce';
}

function asDialect(value: string | null): 'postgres' | 'clickhouse' | 'mysql' {
  if (value === 'clickhouse' || value === 'mysql' || value === 'postgres') {
    return value;
  }
  return 'postgres';
}

function sqlFromMetric(
  sqlByDialect: Record<string, string>,
  dialect: 'postgres' | 'clickhouse' | 'mysql',
): string {
  return (
    sqlByDialect[dialect] ??
    sqlByDialect.postgres ??
    sqlByDialect.clickhouse ??
    sqlByDialect.mysql ??
    ''
  );
}

export function PlaygroundPage() {
  const [params] = useSearchParams();
  const metricSlug = params.get('metric');
  const sqlParam = params.get('sql');
  const dialect = asDialect(params.get('dialect'));

  const metric = useQuery({
    queryKey: ['metrics', 'detail', metricSlug],
    queryFn: () => api.getMetric(metricSlug!),
    enabled: Boolean(metricSlug),
  });

  const seedKey = [
    metricSlug ?? '',
    sqlParam ?? '',
    dialect,
    metric.data?.slug ?? '',
  ].join(':');

  if (metricSlug && metric.isLoading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <p className="text-slate-500">Loading metric SQL…</p>
      </main>
    );
  }

  const metricSql = metric.data
    ? sqlFromMetric(metric.data.sqlByDialect, dialect)
    : '';
  const initialSql = sqlParam ?? (metricSql || DEFAULT_SQL);
  const initialDataset = asDataset(
    params.get('dataset') ?? metric.data?.dataset ?? null,
  );

  return (
    <PlaygroundEditor
      key={seedKey}
      initialSql={initialSql}
      initialDialect={dialect}
      initialDataset={initialDataset}
      metricSlug={metricSlug}
      metricTitle={metric.data?.title}
      metricSqlByDialect={metric.data?.sqlByDialect}
    />
  );
}

function PlaygroundEditor({
  initialSql,
  initialDialect,
  initialDataset,
  metricSlug,
  metricTitle,
  metricSqlByDialect,
}: {
  initialSql: string;
  initialDialect: 'postgres' | 'clickhouse' | 'mysql';
  initialDataset: DatasetSlug;
  metricSlug: string | null;
  metricTitle?: string;
  metricSqlByDialect?: Record<string, string>;
}) {
  usePageScopes(['playground', 'list']);
  const editorRef = useRef<SqlEditorHandle>(null);
  const [params, setParams] = useSearchParams();
  const dialect = asDialect(params.get('dialect') ?? initialDialect);
  const dataset = asDataset(params.get('dataset') ?? initialDataset);
  const [sql, setSql] = useState(initialSql);
  const [result, setResult] = useState<QueryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const runKeys = useAriaKeyshortcuts('playground.run');

  const visibleDatasets = useMemo(
    () =>
      [
        { value: 'ecommerce' as const, label: 'E-commerce' },
        { value: 'saas' as const, label: 'SaaS' },
        { value: 'mobile_game' as const, label: 'Mobile game' },
      ],
    [],
  );

  const runMutation = useMutation({
    mutationFn: () => api.runQuery({ dialect, dataset, sql }),
    onSuccess: (data) => {
      setResult(data);
      setError(null);
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : 'Run failed');
    },
  });

  const canRun = !runMutation.isPending && Boolean(sql.trim());
  useCommand('playground.run', () => {
    if (canRun) runMutation.mutate();
  });
  useCommand('playground.focusEditor', () => editorRef.current?.focus());

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
        SQL playground
      </h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        Free editor on any sandbox dataset. Queries are read-only with row and
        time limits.
        {metricSlug && metricTitle ? (
          <>
            {' '}
            Loaded from{' '}
            <Link
              to={`/metrics/${metricSlug}`}
              className="font-medium text-teal-700 hover:underline"
            >
              {metricTitle}
            </Link>
            .
          </>
        ) : null}
      </p>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <DialectDatasetPicker
          dialect={dialect}
          dataset={
            dataset.endsWith('_v2')
              ? (dataset.replace(/_v2$/, '') as DatasetSlug)
              : dataset
          }
          datasets={visibleDatasets}
          onDialectChange={(next) => {
            const nextParams = new URLSearchParams(params);
            nextParams.set('dialect', next);
            setParams(nextParams, { replace: true });
            if (metricSqlByDialect && metricSlug && params.get('sql') == null) {
              const nextSql = sqlFromMetric(metricSqlByDialect, next);
              if (nextSql) {
                setSql(nextSql);
              }
            }
          }}
          onDatasetChange={(next) => {
            const nextParams = new URLSearchParams(params);
            nextParams.set('dataset', next);
            setParams(nextParams, { replace: true });
          }}
        />
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          disabled={!canRun}
          onClick={() => runMutation.mutate()}
          aria-keyshortcuts={runKeys}
        >
          {runMutation.isPending ? 'Running…' : 'Run'}
          <Kbd
            commandId="playground.run"
            className="border-slate-600 bg-slate-800 text-slate-200"
          />
        </button>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(16rem,1fr)]">
        <div className="flex flex-col gap-3">
          <SqlEditor
            ref={editorRef}
            value={sql}
            onChange={setSql}
            dataset={dataset.replace(/_v2$/, '')}
            path="playground.sql"
            height="360px"
          />
          {error ? (
            <p className="text-sm text-rose-700" role="alert">
              {error}
            </p>
          ) : null}
          <div className="rounded-xl border border-slate-200 bg-white/90 p-3">
            <p className="mb-2 text-sm font-semibold text-slate-800">Results</p>
            <ResultsGrid result={result} />
          </div>
        </div>
        <aside className="rounded-xl border border-slate-200 bg-white/90 p-3">
          <p className="mb-3 text-sm font-semibold text-slate-800">
            Schema explorer
          </p>
          <SchemaExplorer
            dataset={dataset.replace(/_v2$/, '')}
            dialect={dialect}
            onInsert={(snippet) => editorRef.current?.insertAtCursor(snippet)}
          />
        </aside>
      </div>
    </main>
  );
}
