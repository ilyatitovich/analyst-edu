import type { DatasetSlug, RunDataset } from '@analyst-edu/shared';

const DIALECTS = [
  { value: 'postgres', label: 'Postgres' },
  { value: 'clickhouse', label: 'ClickHouse' },
  { value: 'mysql', label: 'MySQL' },
] as const;

export type SqlDialect = (typeof DIALECTS)[number]['value'];

const DATASETS: { value: DatasetSlug; label: string }[] = [
  { value: 'ecommerce', label: 'E-commerce' },
  { value: 'saas', label: 'SaaS' },
  { value: 'mobile_game', label: 'Mobile game' },
  { value: 'interview', label: 'Interview' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'finance', label: 'Finance' },
  { value: 'igaming', label: 'iGaming' },
];

interface DialectDatasetPickerProps {
  dialect: SqlDialect;
  dataset: RunDataset;
  dialects?: string[];
  datasets?: { value: RunDataset; label: string }[];
  onDialectChange: (dialect: SqlDialect) => void;
  onDatasetChange: (dataset: RunDataset) => void;
  datasetLocked?: boolean;
}

export function DialectDatasetPicker({
  dialect,
  dataset,
  dialects,
  datasets = DATASETS,
  onDialectChange,
  onDatasetChange,
  datasetLocked = false,
}: DialectDatasetPickerProps) {
  const dialectOptions = dialects?.length
    ? DIALECTS.filter((d) => dialects.includes(d.value))
    : DIALECTS;

  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
        Dialect
        <select
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900"
          value={dialect}
          onChange={(event) =>
            onDialectChange(event.target.value as SqlDialect)
          }
        >
          {dialectOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
        Dataset
        <select
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 disabled:bg-slate-100"
          value={dataset}
          disabled={datasetLocked}
          onChange={(event) =>
            onDatasetChange(event.target.value as RunDataset)
          }
        >
          {datasets.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
