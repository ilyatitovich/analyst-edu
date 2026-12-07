import { useEffect, useMemo, useState } from 'react';
import { VegaChart } from './VegaChart';

export type ChartBuilderValue = {
  mark: string;
  encodings: {
    x?: { field?: string; aggregate?: string; type?: string; sort?: string };
    y?: { field?: string; aggregate?: string; type?: string; sort?: string };
    color?: { field?: string; aggregate?: string; type?: string };
  };
  title?: string;
  vegaLite: Record<string, unknown>;
};

type Props = {
  columns: string[];
  rows: Record<string, unknown>[];
  onChange?: (value: ChartBuilderValue) => void;
  initial?: Partial<ChartBuilderValue>;
};

const MARKS = ['bar', 'line', 'area', 'point', 'arc'] as const;
const AGGS = ['', 'count', 'sum', 'mean', 'min', 'max'] as const;

function inferType(field: string | undefined, rows: Record<string, unknown>[]): string {
  if (!field) return 'nominal';
  const sample = rows.find((r) => r[field] != null)?.[field];
  if (typeof sample === 'number') return 'quantitative';
  if (
    typeof sample === 'string' &&
    /^\d{4}-\d{2}-\d{2}/.test(sample)
  ) {
    return 'temporal';
  }
  return 'nominal';
}

export function ChartBuilder({ columns, rows, onChange, initial }: Props) {
  const [mark, setMark] = useState(initial?.mark ?? 'bar');
  const [xField, setXField] = useState(initial?.encodings?.x?.field ?? columns[0] ?? '');
  const [yField, setYField] = useState(initial?.encodings?.y?.field ?? columns[1] ?? '');
  const [yAgg, setYAgg] = useState(initial?.encodings?.y?.aggregate ?? 'sum');
  const [colorField, setColorField] = useState(initial?.encodings?.color?.field ?? '');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [sort, setSort] = useState(initial?.encodings?.x?.sort ?? '');

  const value = useMemo((): ChartBuilderValue => {
    const xType = inferType(xField, rows);
    const yType = yAgg === 'count' ? 'quantitative' : inferType(yField, rows);
    const encodings: ChartBuilderValue['encodings'] = {
      x: {
        field: xField || undefined,
        type: xType,
        sort: sort || undefined,
      },
      y:
        yAgg === 'count'
          ? { aggregate: 'count', type: 'quantitative' }
          : {
              field: yField || undefined,
              aggregate: yAgg || undefined,
              type: yType,
            },
    };
    if (colorField) {
      encodings.color = {
        field: colorField,
        type: inferType(colorField, rows),
      };
    }

    const encoding: Record<string, unknown> = {
      x: {
        field: encodings.x?.field,
        type: encodings.x?.type,
        ...(sort ? { sort } : {}),
      },
      y:
        yAgg === 'count'
          ? { aggregate: 'count', type: 'quantitative' }
          : {
              field: encodings.y?.field,
              type: encodings.y?.type,
              ...(yAgg ? { aggregate: yAgg } : {}),
            },
    };
    if (colorField) {
      encoding.color = {
        field: colorField,
        type: encodings.color?.type,
      };
    }

    const vegaLite: Record<string, unknown> = {
      $schema: 'https://vega.github.io/schema/vega-lite/v5.json',
      data: { values: rows.slice(0, 5000) },
      mark,
      encoding,
      ...(title ? { title } : {}),
      width: 'container',
      height: 280,
    };

    return { mark, encodings, title: title || undefined, vegaLite };
  }, [mark, xField, yField, yAgg, colorField, title, sort, rows]);

  useEffect(() => {
    onChange?.(value);
  }, [value, onChange]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <label className="text-xs font-medium text-slate-600">
          Mark
          <select
            className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            value={mark}
            onChange={(e) => setMark(e.target.value)}
          >
            {MARKS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">
          X field
          <select
            className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            value={xField}
            onChange={(e) => setXField(e.target.value)}
          >
            {columns.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">
          Y field
          <select
            className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            value={yField}
            onChange={(e) => setYField(e.target.value)}
            disabled={yAgg === 'count'}
          >
            {columns.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">
          Y aggregate
          <select
            className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            value={yAgg}
            onChange={(e) => setYAgg(e.target.value)}
          >
            {AGGS.map((a) => (
              <option key={a || 'none'} value={a}>
                {a || '(none)'}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">
          Color
          <select
            className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            value={colorField}
            onChange={(e) => setColorField(e.target.value)}
          >
            <option value="">(none)</option>
            {columns.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">
          X sort
          <select
            className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="">(default)</option>
            <option value="ascending">ascending</option>
            <option value="descending">descending</option>
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600 sm:col-span-2">
          Title
          <input
            className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Optional chart title"
          />
        </label>
      </div>
      {rows.length > 0 ? (
        <VegaChart spec={value.vegaLite} />
      ) : (
        <p className="rounded-md border border-dashed border-slate-300 p-6 text-sm text-slate-500">
          Run a query to populate chart data.
        </p>
      )}
    </div>
  );
}
