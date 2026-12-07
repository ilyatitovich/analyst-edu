import { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import type {
  DatasetSlug,
  QueryResult,
  RunDataset,
  UserDatasetSummary,
} from '@analyst-edu/shared';
import { ChartBuilder } from '../components/ChartBuilder';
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

const UPLOAD_SQL = `-- Your uploaded CSV lives in table "data"
SELECT *
FROM data
LIMIT 20;
`;

const DATASET_SLUGS = new Set<DatasetSlug>([
  'ecommerce',
  'ecommerce_v2',
  'saas',
  'saas_v2',
  'mobile_game',
  'mobile_game_v2',
  'interview',
  'interview_v2',
  'marketing',
  'marketing_v2',
  'finance',
  'finance_v2',
  'ecommerce_incident',
]);

function isUploadSchema(value: string): boolean {
  return /^u_[a-z0-9_]+$/i.test(value);
}

function asDataset(value: string | null): RunDataset {
  if (value && DATASET_SLUGS.has(value as DatasetSlug)) {
    return value as DatasetSlug;
  }
  if (value && isUploadSchema(value)) {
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

function pickerDataset(dataset: RunDataset): RunDataset {
  if (isUploadSchema(dataset)) return dataset;
  if (dataset.endsWith('_v2')) {
    return dataset.replace(/_v2$/, '') as DatasetSlug;
  }
  return dataset;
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
  const paramDataset = params.get('dataset');
  const initialDataset = asDataset(
    paramDataset ?? metric.data?.dataset ?? null,
  );
  const initialSql =
    sqlParam ??
    (metricSql ||
      (isUploadSchema(initialDataset) ? UPLOAD_SQL : DEFAULT_SQL));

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
  initialDataset: RunDataset;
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
  const isUpload = isUploadSchema(dataset);

  const me = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: api.me,
    retry: false,
  });
  const loggedIn = !(
    me.isError &&
    me.error instanceof ApiError &&
    me.error.status === 401
  );
  const uploads = useQuery({
    queryKey: ['uploads', 'mine'],
    queryFn: api.listMyUploads,
    enabled: loggedIn && Boolean(me.data),
  });

  const visibleDatasets = useMemo(() => {
    const builtIn: { value: RunDataset; label: string }[] = [
      { value: 'ecommerce', label: 'E-commerce' },
      { value: 'saas', label: 'SaaS' },
      { value: 'mobile_game', label: 'Mobile game' },
      { value: 'interview', label: 'Interview' },
      { value: 'marketing', label: 'Marketing' },
      { value: 'finance', label: 'Finance' },
      { value: 'ecommerce_incident', label: 'E-com incident' },
    ];
    const mine = (uploads.data ?? []).map((ds) => ({
      value: ds.schemaName as RunDataset,
      label: `Upload · ${ds.title}`,
    }));
    return [...builtIn, ...mine];
  }, [uploads.data]);

  const activeUpload = useMemo(
    () =>
      (uploads.data ?? []).find((ds) => ds.schemaName === dataset) ?? null,
    [uploads.data, dataset],
  );

  const chartRows = useMemo(() => {
    if (!result) return [];
    const cols = result.columns.map((c) => c.name);
    return result.rows.map((row) =>
      Object.fromEntries(cols.map((name, i) => [name, row[i]])),
    );
  }, [result]);
  const chartColumns = useMemo(
    () => result?.columns.map((c) => c.name) ?? [],
    [result],
  );

  const runMutation = useMutation({
    mutationFn: () =>
      api.runQuery({
        dialect: isUpload ? 'postgres' : dialect,
        dataset,
        sql,
      }),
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
        ) : null}{' '}
        <Link to="/uploads" className="font-medium text-teal-700 hover:underline">
          Upload a CSV
        </Link>{' '}
        to query your own data (Postgres only).
      </p>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <DialectDatasetPicker
          dialect={isUpload ? 'postgres' : dialect}
          dataset={pickerDataset(dataset)}
          dialects={isUpload ? ['postgres'] : undefined}
          datasets={visibleDatasets}
          onDialectChange={(next) => {
            if (isUpload) return;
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
            if (isUploadSchema(next)) {
              nextParams.set('dialect', 'postgres');
              if (!params.get('sql')) {
                setSql(UPLOAD_SQL);
              }
            }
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
            dataset={
              isUpload
                ? 'ecommerce'
                : dataset.replace(/_v2$/, '')
            }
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
          {chartColumns.length > 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white/90 p-3">
              <p className="mb-2 text-sm font-semibold text-slate-800">
                Chart builder
              </p>
              <ChartBuilder columns={chartColumns} rows={chartRows} />
            </div>
          ) : null}
        </div>
        <aside className="rounded-xl border border-slate-200 bg-white/90 p-3">
          <p className="mb-3 text-sm font-semibold text-slate-800">
            Schema explorer
          </p>
          {isUpload ? (
            <UploadSchemaPanel upload={activeUpload} dataset={dataset} />
          ) : (
            <SchemaExplorer
              dataset={dataset.replace(/_v2$/, '').replace(/_incident$/, '')}
              dialect={dialect}
              onInsert={(snippet) => editorRef.current?.insertAtCursor(snippet)}
            />
          )}
        </aside>
      </div>
    </main>
  );
}

function UploadSchemaPanel({
  upload,
  dataset,
}: {
  upload: UserDatasetSummary | null;
  dataset: string;
}) {
  if (!upload) {
    return (
      <p className="text-sm text-slate-500">
        Uploaded schema <code className="font-mono text-xs">{dataset}</code>.
        Table is always <code className="font-mono text-xs">data</code>.
      </p>
    );
  }

  return (
    <div className="space-y-2 text-sm">
      <p className="font-medium text-slate-900">{upload.title}</p>
      <p className="font-mono text-xs text-slate-500">
        {upload.schemaName}.{upload.tableName} · {upload.rowCount} rows
      </p>
      <ul className="mt-2 space-y-1">
        {upload.columns.map((col) => (
          <li key={col.name} className="font-mono text-xs text-slate-700">
            {col.name}{' '}
            <span className="text-slate-500">{col.type}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
