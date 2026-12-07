import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRovingFocus } from '../hooks/useRovingFocus';
import { api, type DatasetSchema } from '../lib/api';
import { ResultsGrid } from './ResultsGrid';

interface SchemaExplorerProps {
  dataset: string;
  dialect: 'postgres' | 'clickhouse' | 'mysql';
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

type FlatRow =
  | { kind: 'table'; name: string; columnCount: number }
  | { kind: 'column'; table: string; name: string; type: string };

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
  const rows = useMemo(() => {
    const list: FlatRow[] = [];
    for (const table of schema.tables) {
      list.push({
        kind: 'table',
        name: table.name,
        columnCount: table.columns.length,
      });
      if (openTable === table.name) {
        for (const col of table.columns) {
          list.push({
            kind: 'column',
            table: table.name,
            name: col.name,
            type: col.type,
          });
        }
      }
    }
    return list;
  }, [schema.tables, openTable]);

  const roving = useRovingFocus({
    count: rows.length,
    vimKeys: true,
    onActivate: (index) => {
      const row = rows[index];
      if (!row) return;
      if (row.kind === 'table') {
        onToggle(row.name);
      } else {
        onInsert?.(row.name);
      }
    },
    onExpand: (index) => {
      const row = rows[index];
      if (row?.kind === 'table' && openTable !== row.name) {
        onToggle(row.name);
      }
    },
    onCollapse: (index) => {
      const row = rows[index];
      if (row?.kind === 'table' && openTable === row.name) {
        onToggle(row.name);
      }
      if (row?.kind === 'column' && openTable === row.table) {
        onToggle(row.table);
      }
    },
  });

  return (
    <ul
      className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white"
      role="tree"
      aria-label="Dataset schema"
      onKeyDown={(event) => {
        if (event.key === 'i' || event.key === 'I') {
          const row = rows[roving.activeIndex];
          if (!row || !onInsert) return;
          event.preventDefault();
          onInsert(row.kind === 'table' ? row.name : row.name);
        }
      }}
    >
      {rows.map((row, index) => {
        const props = roving.getItemProps(index);
        if (row.kind === 'table') {
          const open = openTable === row.name;
          return (
            <li key={`t:${row.name}`} role="treeitem" aria-expanded={open}>
              <div className="flex items-center gap-2 px-3 py-2">
                <button
                  type="button"
                  {...props}
                  className="flex flex-1 items-center gap-2 text-left text-sm font-medium text-slate-800 outline-none"
                  onClick={() => onToggle(row.name)}
                >
                  <span aria-hidden="true" className="text-slate-400">
                    {open ? '▾' : '▸'}
                  </span>
                  {row.name}
                  <span className="font-normal text-slate-400">
                    {row.columnCount} cols
                  </span>
                </button>
                {onInsert ? (
                  <button
                    type="button"
                    className="text-xs font-medium text-teal-700 hover:underline"
                    onClick={() => onInsert(row.name)}
                    tabIndex={-1}
                  >
                    Insert
                  </button>
                ) : null}
              </div>
            </li>
          );
        }
        return (
          <li
            key={`c:${row.table}.${row.name}`}
            role="treeitem"
            className="border-t border-slate-100 bg-slate-50/80"
          >
            <div className="flex items-center justify-between gap-2 px-3 py-0.5 ps-8 font-mono text-xs text-slate-700">
              <button
                type="button"
                {...props}
                className="hover:text-teal-800 outline-none"
                onClick={() => onInsert?.(row.name)}
              >
                {row.name}
              </button>
              <span className="text-slate-400">{row.type}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
