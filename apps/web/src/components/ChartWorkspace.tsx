import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CheckResult, DatasetSlug, Dialect } from '@analyst-edu/shared';
import { ChartBuilder, type ChartBuilderValue } from './ChartBuilder';
import { CheckDiff } from './CheckDiff';
import { useNextTask } from '../hooks/useNextTask';
import { DialectDatasetPicker } from './DialectDatasetPicker';
import { ResultsGrid } from './ResultsGrid';
import { SqlEditor } from './SqlEditor';
import { api, type PublicTaskDetail } from '../lib/api';

const DEFAULT_SQL = `SELECT category, SUM(price) AS revenue
FROM items
GROUP BY 1
ORDER BY 2 DESC
LIMIT 20;`;

export function ChartWorkspace({
  task,
  attemptId,
}: {
  task: PublicTaskDetail;
  attemptId?: string;
}) {
  const queryClient = useQueryClient();
  const nextTask = useNextTask(task.skillSlug, task.id, !attemptId);
  const [dialect, setDialect] = useState<Dialect>(
    (task.dialects[0] as Dialect) ?? 'postgres',
  );
  const [dataset, setDataset] = useState<DatasetSlug>(
    (task.dataset as DatasetSlug) ?? 'ecommerce',
  );
  const [sql, setSql] = useState(task.starterCode || DEFAULT_SQL);
  const [columns, setColumns] = useState<string[]>([]);
  const [rowObjects, setRowObjects] = useState<Record<string, unknown>[]>([]);
  const [queryResult, setQueryResult] = useState<import('@analyst-edu/shared').QueryResult | null>(null);
  const [chart, setChart] = useState<ChartBuilderValue | null>(null);
  const [check, setCheck] = useState<CheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = useMutation({
    mutationFn: api.submit,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['progress', 'me'] });
    },
  });

  const dialectOptions = useMemo(
    () => (task.dialects.length ? task.dialects : ['postgres']) as Dialect[],
    [task.dialects],
  );

  async function onRun() {
    setError(null);
    setCheck(null);
    try {
      const result = await api.runQuery({ dialect, dataset, sql });
      const cols = result.columns.map((c) => c.name);
      setColumns(cols);
      setQueryResult(result);
      setRowObjects(
        result.rows.map((row) =>
          Object.fromEntries(cols.map((name, i) => [name, row[i]])),
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function onSubmit() {
    if (!chart) {
      setError('Build a chart before submitting');
      return;
    }
    setError(null);
    try {
      const response = await submit.mutateAsync({
        kind: 'chart',
        taskId: task.id,
        chart: {
          mark: chart.mark,
          encodings: chart.encodings,
          title: chart.title,
        },
        data: rowObjects,
        dialect,
        sql,
        attemptId,
      });
      setCheck(response.check);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <DialectDatasetPicker
        dialect={dialect}
        dataset={dataset}
        dialects={dialectOptions}
        onDialectChange={setDialect}
        onDatasetChange={(next) => {
          if (!next.startsWith('u_')) {
            setDataset(next as DatasetSlug);
          }
        }}
      />
      <SqlEditor value={sql} onChange={setSql} height="200px" />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void onRun()}
          className="rounded-md bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900"
        >
          Run SQL
        </button>
        <button
          type="button"
          onClick={() => void onSubmit()}
          disabled={submit.isPending}
          className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
        >
          Submit chart
        </button>
      </div>
      {error ? <p className="text-sm text-rose-700">{error}</p> : null}
      {queryResult ? <ResultsGrid result={queryResult} /> : null}
      <ChartBuilder
        columns={columns}
        rows={rowObjects}
        onChange={setChart}
      />
      {check ? <CheckDiff check={check} nextTask={nextTask} /> : null}
    </div>
  );
}
