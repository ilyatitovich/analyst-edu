import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, type DatasetSchema } from '../lib/api';
import { ResultsGrid } from './ResultsGrid';

interface SchemaExplorerProps {
  dataset: string;
  dialect: 'postgres' | 'clickhouse';
  onInsert?: (snippet: string) => void;
}

export function SchemaExplorer({
  dataset,
  dialect,
  onInsert,
}: SchemaExplorerProps) {
  const [openTable, setOpenTable] = useState<string | null>(null);
  const schema = useQuery({
    queryKey: ['datasets', dataset, 'schema'],
    queryFn: () => api.getDatasetSchema(dataset),
  });
  const sample = useQuery({
    queryKey: ['datasets', dataset, 'sample', openTable, dialect],
    queryFn: () => api.sampleTable(dataset, openTable!, dialect),
    enabled: Boolean(openTable),
  });

  if (schema.isLoading) {
    return <p className="text-sm text-slate-500">Loading schema…</p>;
  }

  if (schema.isError || !schema.data) {
    return (
      <p className="text-sm text-rose-700">
        Could not load schema for {dataset}.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <SchemaTableList
        schema={schema.data}
        openTable={openTable}
        onToggle={(name) =>
          setOpenTable((current) => (current === name ? null : name))
        }
        onInsert={onInsert}
      />
      {openTable ? (
        <div>
          <p className="mb-1 text-xs font-medium tracking-wide text-slate-500 uppercase">
            Sample · {openTable}
          </p>
          {sample.isLoading ? (
            <p className="text-sm text-slate-500">Loading sample…</p>
          ) : sample.isError ? (
            <p className="text-sm text-rose-700">Sample unavailable.</p>
          ) : (
            <ResultsGrid result={sample.data ?? null} />
          )}
        </div>
      ) : null}
    </div>
  );
}

function SchemaTableList({
  schema,
  openTable,
  onToggle,
  onInsert,
}: {
  schema: DatasetSchema;
  openTable: string | null;
  onToggle: (name: string) => void;
  onInsert?: (snippet: string) => void;
}) {
  return (
    <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
      {schema.tables.map((table) => {
        const open = openTable === table.name;
        return (
          <li key={table.name}>
            <div className="flex items-center gap-2 px-3 py-2">
              <button
                type="button"
                className="flex flex-1 items-center gap-2 text-left text-sm font-medium text-slate-800"
                aria-expanded={open}
                onClick={() => onToggle(table.name)}
              >
                <span aria-hidden="true" className="text-slate-400">
                  {open ? '▾' : '▸'}
                </span>
                {table.name}
                <span className="font-normal text-slate-400">
                  {table.columns.length} cols
                </span>
              </button>
              {onInsert ? (
                <button
                  type="button"
                  className="text-xs font-medium text-teal-700 hover:underline"
                  onClick={() => onInsert(table.name)}
                >
                  Insert
                </button>
              ) : null}
            </div>
            {open ? (
              <ul className="border-t border-slate-100 bg-slate-50/80 px-3 py-2">
                {table.columns.map((col) => (
                  <li
                    key={col.name}
                    className="flex items-center justify-between gap-2 py-0.5 font-mono text-xs text-slate-700"
                  >
                    <button
                      type="button"
                      className="hover:text-teal-800"
                      onClick={() => onInsert?.(col.name)}
                    >
                      {col.name}
                    </button>
                    <span className="text-slate-400">{col.type}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
