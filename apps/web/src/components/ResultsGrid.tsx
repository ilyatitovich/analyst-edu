import type { CSSProperties } from 'react';
import type { QueryResult } from '@analyst-edu/shared';

interface ResultsGridProps {
  result: QueryResult | null;
  emptyMessage?: string;
}

function cellText(value: string | number | boolean | null): string {
  if (value === null) return 'NULL';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  return String(value);
}

export function ResultsGrid({
  result,
  emptyMessage = 'Run a query to see results.',
}: ResultsGridProps) {
  if (!result) {
    return (
      <p className="px-3 py-6 text-sm text-slate-500">{emptyMessage}</p>
    );
  }

  const labelVars = Object.fromEntries(
    result.columns.map((col, index) => [
      `--label-${index + 1}`,
      JSON.stringify(col.name),
    ]),
  ) as CSSProperties;

  return (
    <div className="flex flex-col gap-2">
      <p className="px-1 text-xs text-slate-500">
        {result.rowCount} row{result.rowCount === 1 ? '' : 's'}
        {result.truncated ? ' (truncated)' : ''} · {result.durationMs} ms
      </p>
      <div
        tabIndex={0}
        role="region"
        aria-label="Query results"
        className="results-table-wrapper max-h-[min(420px,50vh)] overflow-auto rounded-lg border border-slate-200 bg-white"
        style={labelVars}
      >
        <table className="results-table w-full border-separate border-spacing-0 text-left text-sm">
          <caption className="sr-only">Query results</caption>
          <thead>
            <tr>
              {result.columns.map((col) => (
                <th
                  key={col.name}
                  scope="col"
                  className="sticky top-0 z-[1] border-b border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-700 whitespace-nowrap"
                >
                  {col.name}
                  {col.type ? (
                    <span className="ms-1 font-normal text-slate-400">
                      {col.type}
                    </span>
                  ) : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.rows.length === 0 ? (
              <tr>
                <td
                  colSpan={Math.max(1, result.columns.length)}
                  className="px-3 py-4 text-slate-500"
                >
                  No rows returned.
                </td>
              </tr>
            ) : (
              result.rows.map((row, rowIndex) => (
                <tr key={rowIndex} className="odd:bg-white even:bg-slate-50/60">
                  {row.map((cell, cellIndex) => (
                    <td
                      key={cellIndex}
                      className="border-b border-slate-100 px-3 py-1.5 font-mono text-[13px] text-slate-800 whitespace-nowrap"
                      data-label={result.columns[cellIndex]?.name}
                    >
                      {cellText(cell)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
