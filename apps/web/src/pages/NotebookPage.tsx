import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Dialect, NotebookCell } from '@analyst-edu/shared';
import { Markdown } from '../components/Markdown';
import { PageTitle } from '../components/PageTitle';
import { ResultsGrid } from '../components/ResultsGrid';
import { SqlEditor } from '../components/SqlEditor';
import { VegaChart } from '../components/VegaChart';
import { ApiError, api } from '../lib/api';
import {
  initPyodide,
  interruptPyodide,
  restartPyodide,
  runPython,
} from '../lib/pyodide-client';

type CellDisplay =
  | { type: 'dataframe'; data: Record<string, unknown>[]; columns: string[] }
  | { type: 'json'; data: unknown };

type CellOutput = {
  stdout?: string;
  error?: string;
  images?: string[];
  charts?: Record<string, unknown>[];
  displays?: CellDisplay[];
  result?: import('@analyst-edu/shared').QueryResult;
  empty?: boolean;
};

function newCell(type: NotebookCell['type']): NotebookCell {
  const source =
    type === 'sql'
      ? 'SELECT 1;'
      : type === 'markdown'
        ? '## Note'
        : 'import edu\nimport pandas as pd\n';
  return {
    id: `c-${crypto.randomUUID().slice(0, 8)}`,
    type,
    source,
    dialect: type === 'sql' ? 'postgres' : undefined,
    bindAs: type === 'sql' ? 'df' : undefined,
  };
}

export function NotebooksListPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const notebooks = useQuery({
    queryKey: ['notebooks'],
    queryFn: api.listNotebooks,
  });
  const create = useMutation({
    mutationFn: () =>
      api.createNotebook({
        title: 'Untitled notebook',
        dataset: 'ecommerce',
        cells: [newCell('markdown'), newCell('python')],
      }),
    onSuccess: (nb) => {
      void queryClient.invalidateQueries({ queryKey: ['notebooks'] });
      void navigate(`/notebooks/${nb.id}`);
    },
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900">Notebooks</h1>
          <p className="mt-1 text-slate-600">
            Kaggle-style notebooks with Python, Markdown, and SQL cells.
          </p>
        </div>
        <button
          type="button"
          onClick={() => create.mutate()}
          className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          New notebook
        </button>
      </div>
      {notebooks.isError ? (
        <p className="mt-6 text-rose-700">
          {notebooks.error instanceof ApiError
            ? notebooks.error.message
            : 'Failed to load notebooks (are you logged in?)'}
        </p>
      ) : null}
      <ul className="mt-8 space-y-3">
        {(notebooks.data ?? []).map((nb) => (
          <li key={nb.id}>
            <Link
              to={`/notebooks/${nb.id}`}
              className="block rounded-xl border border-slate-200 bg-white px-5 py-4 hover:border-teal-300"
            >
              <p className="font-medium text-slate-900">{nb.title}</p>
              <p className="mt-1 text-xs text-slate-500">
                {nb.dataset ?? 'no dataset'} · updated{' '}
                {new Date(nb.updatedAt).toLocaleString()}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

export function NotebookPage() {
  const { id = '' } = useParams();
  const queryClient = useQueryClient();
  const notebook = useQuery({
    queryKey: ['notebooks', id],
    queryFn: () => api.getNotebook(id),
    enabled: Boolean(id),
  });
  const [title, setTitle] = useState('');
  const [cells, setCells] = useState<NotebookCell[]>([]);
  const [dataset, setDataset] = useState<string | null>(null);
  const [outputs, setOutputs] = useState<Record<string, CellOutput>>({});
  const [busyCell, setBusyCell] = useState<string | null>(null);
  const [execCounter, setExecCounter] = useState(1);
  const hydratedId = useRef<string | null>(null);
  const dirty = useRef(false);

  useEffect(() => {
    if (!notebook.data) return;
    // Load server state once per notebook id — do not re-sync after saves
    // (that caused an infinite autosave loop and overwrote in-flight edits).
    if (hydratedId.current === notebook.data.id) return;
    hydratedId.current = notebook.data.id;
    dirty.current = false;
    setTitle(notebook.data.title);
    setCells(notebook.data.cells);
    setDataset(notebook.data.dataset);
  }, [notebook.data]);

  const save = useMutation({
    mutationFn: () =>
      api.updateNotebook(id, { title, dataset, cells }),
    onSuccess: (data) => {
      dirty.current = false;
      // Update cache metadata without feeding cells back into local state.
      void queryClient.setQueryData(['notebooks', id], {
        ...data,
        title,
        dataset,
        cells,
      });
    },
  });

  useEffect(() => {
    if (!notebook.data || hydratedId.current !== id) return;
    dirty.current = true;
    const handle = window.setTimeout(() => {
      if (!dirty.current || save.isPending) return;
      save.mutate();
    }, 1200);
    return () => window.clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, cells, dataset, id]);

  const tablesCache = useMemo(() => new Map<string, { name: string; csv: string }[]>(), []);

  const loadTables = useCallback(
    async (slug: string) => {
      if (tablesCache.has(slug)) return tablesCache.get(slug)!;
      const schema = await api.getDatasetSchema(slug);
      const tables = [];
      for (const table of schema.tables) {
        const exported = await api.exportTableCsv(slug, table.name);
        tables.push({ name: table.name, csv: exported.csv });
      }
      tablesCache.set(slug, tables);
      return tables;
    },
    [tablesCache],
  );

  async function runCell(cell: NotebookCell) {
    setBusyCell(cell.id);
    try {
      if (cell.type === 'markdown') return;
      if (cell.type === 'sql') {
        if (!dataset) throw new Error('Pick a dataset first');
        const result = await api.runQuery({
          dialect: (cell.dialect as Dialect) ?? 'postgres',
          dataset: dataset as never,
          sql: cell.source,
        });
        const cols = result.columns.map((c) => c.name);
        setOutputs((prev) => ({
          ...prev,
          [cell.id]: {
            result,
          },
        }));
        // Bind into Pyodide as DataFrame.
        if (cell.bindAs) {
          await initPyodide();
          const records = result.rows.map((row) =>
            Object.fromEntries(cols.map((name, i) => [name, row[i]])),
          );
          // json.loads handles JSON null/true/false; raw JSON.stringify does not.
          await runPython({
            code: `import json\nimport pandas as pd\n${cell.bindAs} = pd.DataFrame(json.loads(${JSON.stringify(JSON.stringify(records))}))\n`,
            persistGlobals: true,
          });
        }
        setCells((prev) =>
          prev.map((c) =>
            c.id === cell.id ? { ...c, executionCount: execCounter } : c,
          ),
        );
        setExecCounter((n) => n + 1);
        return;
      }

      await initPyodide();
      const tables = dataset ? await loadTables(dataset) : [];
      const result = await runPython({
        code: cell.source,
        tables,
        persistGlobals: true,
      });
      const displays = (result.displays as CellDisplay[] | undefined) ?? [];
      const charts = (result.charts as Record<string, unknown>[]) ?? [];
      const images = result.images ?? [];
      const stdout = result.stdout ?? '';
      setOutputs((prev) => ({
        ...prev,
        [cell.id]: {
          stdout,
          images,
          charts,
          displays,
          empty:
            !stdout &&
            displays.length === 0 &&
            charts.length === 0 &&
            images.length === 0,
        },
      }));
      setCells((prev) =>
        prev.map((c) =>
          c.id === cell.id ? { ...c, executionCount: execCounter } : c,
        ),
      );
      setExecCounter((n) => n + 1);
    } catch (err) {
      setOutputs((prev) => ({
        ...prev,
        [cell.id]: {
          error: err instanceof Error ? err.message : String(err),
        },
      }));
    } finally {
      setBusyCell(null);
    }
  }

  async function runAll() {
    for (const cell of cells) {
      if (cell.type === 'markdown') continue;
      await runCell(cell);
    }
  }

  if (notebook.isLoading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10">
        <p className="text-slate-500">Loading notebook…</p>
      </main>
    );
  }

  if (notebook.isError || !notebook.data) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10">
        <p className="text-rose-700">
          {notebook.error instanceof ApiError
            ? notebook.error.message
            : 'Notebook not found'}
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <PageTitle title={title || 'Notebook'} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Link to="/notebooks" className="text-sm text-teal-700 hover:underline">
          ← Notebooks
        </Link>
        <input
          className="min-w-[16rem] flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-lg font-semibold"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <select
          className="rounded-md border border-slate-300 px-2 py-1.5 text-sm"
          value={dataset ?? ''}
          onChange={(e) => setDataset(e.target.value || null)}
        >
          <option value="">(no dataset)</option>
          {[
            'ecommerce',
            'saas',
            'mobile_game',
            'interview',
            'marketing',
            'finance',
            'igaming',
          ].map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => void runAll()}
          className="rounded-md bg-slate-800 px-3 py-1.5 text-sm text-white"
        >
          Run all
        </button>
        <button
          type="button"
          onClick={() => interruptPyodide()}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm"
        >
          Interrupt
        </button>
        <button
          type="button"
          onClick={() => void restartPyodide()}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm"
        >
          Restart
        </button>
        <button
          type="button"
          onClick={async () => {
            const ipynb = await api.exportNotebook(id);
            const blob = new Blob([JSON.stringify(ipynb, null, 2)], {
              type: 'application/json',
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${title || 'notebook'}.ipynb`;
            a.click();
            URL.revokeObjectURL(url);
          }}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm"
        >
          Export .ipynb
        </button>
      </div>

      <div className="space-y-4">
        {cells.map((cell, index) => (
          <div
            key={cell.id}
            className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
          >
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="rounded bg-slate-100 px-2 py-0.5 font-medium uppercase">
                {cell.type}
              </span>
              {cell.executionCount != null ? (
                <span>[{cell.executionCount}]</span>
              ) : null}
              {cell.type === 'sql' ? (
                <>
                  <select
                    className="rounded border border-slate-300 px-1 py-0.5"
                    value={cell.dialect ?? 'postgres'}
                    onChange={(e) =>
                      setCells((prev) =>
                        prev.map((c) =>
                          c.id === cell.id
                            ? { ...c, dialect: e.target.value as Dialect }
                            : c,
                        ),
                      )
                    }
                  >
                    <option value="postgres">postgres</option>
                    <option value="clickhouse">clickhouse</option>
                    <option value="mysql">mysql</option>
                  </select>
                  <input
                    className="w-24 rounded border border-slate-300 px-1 py-0.5"
                    value={cell.bindAs ?? ''}
                    placeholder="bind as"
                    onChange={(e) =>
                      setCells((prev) =>
                        prev.map((c) =>
                          c.id === cell.id
                            ? { ...c, bindAs: e.target.value }
                            : c,
                        ),
                      )
                    }
                  />
                </>
              ) : null}
              <button
                type="button"
                disabled={busyCell === cell.id}
                onClick={() => void runCell(cell)}
                className="rounded bg-teal-700 px-2 py-0.5 text-white disabled:opacity-60"
              >
                Run
              </button>
              <button
                type="button"
                onClick={() =>
                  setCells((prev) => prev.filter((c) => c.id !== cell.id))
                }
                className="rounded border border-slate-300 px-2 py-0.5"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() =>
                  setCells((prev) => {
                    const next = [...prev];
                    next.splice(index + 1, 0, newCell(cell.type));
                    return next;
                  })
                }
                className="rounded border border-slate-300 px-2 py-0.5"
              >
                + Below
              </button>
            </div>
            {cell.type === 'markdown' ? (
              <div className="grid gap-3 md:grid-cols-2">
                <textarea
                  className="min-h-[100px] w-full rounded-md border border-slate-300 p-2 font-mono text-sm"
                  value={cell.source}
                  onChange={(e) =>
                    setCells((prev) =>
                      prev.map((c) =>
                        c.id === cell.id ? { ...c, source: e.target.value } : c,
                      ),
                    )
                  }
                />
                <Markdown>{cell.source}</Markdown>
              </div>
            ) : (
              <SqlEditor
                key={cell.id}
                value={cell.source}
                onChange={(source) =>
                  setCells((prev) =>
                    prev.map((c) =>
                      c.id === cell.id ? { ...c, source } : c,
                    ),
                  )
                }
                language={cell.type === 'python' ? 'python' : 'sql'}
                path={`${cell.id}.${cell.type === 'python' ? 'py' : 'sql'}`}
                height="180px"
              />
            )}
            {outputs[cell.id]?.error ? (
              <p className="mt-2 text-sm text-rose-700">
                {outputs[cell.id]?.error}
              </p>
            ) : null}
            {outputs[cell.id]?.stdout ? (
              <pre className="mt-2 max-h-40 overflow-auto rounded bg-slate-950 p-2 text-xs text-slate-100">
                {outputs[cell.id]?.stdout}
              </pre>
            ) : null}
            {(outputs[cell.id]?.displays ?? []).map((item, i) => (
              <div key={i} className="mt-2">
                {item.type === 'dataframe' ? (
                  <ResultsGrid
                    result={{
                      columns: item.columns.map((name) => ({
                        name,
                        type: 'text',
                      })),
                      rows: item.data.map((row) =>
                        item.columns.map((name) => {
                          const value = row[name];
                          if (
                            value === null ||
                            value === undefined ||
                            typeof value === 'string' ||
                            typeof value === 'number' ||
                            typeof value === 'boolean'
                          ) {
                            return value ?? null;
                          }
                          return JSON.stringify(value);
                        }),
                      ),
                      rowCount: item.data.length,
                      truncated: false,
                      durationMs: 0,
                    }}
                  />
                ) : (
                  <pre className="max-h-60 overflow-auto rounded bg-slate-950 p-2 text-xs text-slate-100">
                    {typeof item.data === 'string'
                      ? item.data
                      : JSON.stringify(item.data, null, 2)}
                  </pre>
                )}
              </div>
            ))}
            {outputs[cell.id]?.empty ? (
              <p className="mt-2 text-xs text-slate-500">
                Ran with no visible output. End the cell with an expression
                (e.g. <code className="font-mono">orders.head()</code>), or use{' '}
                <code className="font-mono">print(...)</code> /{' '}
                <code className="font-mono">edu.display(...)</code>.
              </p>
            ) : null}
            {outputs[cell.id]?.result ? (
              <div className="mt-2">
                <ResultsGrid result={outputs[cell.id]!.result!} />
              </div>
            ) : null}
            {(outputs[cell.id]?.images ?? []).map((src, i) => (
              <img
                key={i}
                src={src}
                alt={`fig-${i}`}
                className="mt-2 max-h-72 rounded border"
              />
            ))}
            {(outputs[cell.id]?.charts ?? []).map((spec, i) =>
              spec.vegaLite ? (
                <VegaChart
                  key={i}
                  spec={spec.vegaLite as Record<string, unknown>}
                />
              ) : null,
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {(['python', 'markdown', 'sql'] as const).map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setCells((prev) => [...prev, newCell(type)])}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm"
          >
            + {type} cell
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-slate-400">
        {save.isPending ? 'Saving…' : save.isSuccess ? 'Saved' : ''}
      </p>
    </main>
  );
}
