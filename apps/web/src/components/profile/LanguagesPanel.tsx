import type { ProfileLanguage } from '@analyst-edu/shared';

const LABELS: Record<string, string> = {
  postgres: 'PostgreSQL',
  clickhouse: 'ClickHouse',
  mysql: 'MySQL',
  python: 'Python',
  excel: 'Excel',
  chart: 'Charts',
};

interface LanguagesPanelProps {
  languages: ProfileLanguage[];
}

export function LanguagesPanel({ languages }: LanguagesPanelProps) {
  if (languages.length === 0) {
    return (
      <section className="rounded-xl border border-[var(--ds-border-color)] bg-[var(--ds-background-100)] p-5 shadow-[var(--ds-shadow-sm)]">
        <h2 className="text-lg font-semibold tracking-tight text-[var(--ds-gray-1000)]">
          Languages
        </h2>
        <p className="mt-2 text-sm text-[var(--ds-gray-900)]">
          No solved tasks yet.
        </p>
      </section>
    );
  }

  const max = Math.max(...languages.map((l) => l.solved));

  return (
    <section className="rounded-xl border border-[var(--ds-border-color)] bg-[var(--ds-background-100)] p-5 shadow-[var(--ds-shadow-sm)]">
      <h2 className="text-lg font-semibold tracking-tight text-[var(--ds-gray-1000)]">
        Languages
      </h2>
      <ul className="mt-4 space-y-3">
        {languages.map((lang) => {
          const pct = max > 0 ? Math.round((lang.solved / max) * 100) : 0;
          return (
            <li key={lang.key}>
              <div className="flex justify-between text-sm">
                <span className="font-medium text-[var(--ds-gray-1000)]">
                  {LABELS[lang.key] ?? lang.key}
                </span>
                <span className="text-[var(--ds-gray-900)]">
                  {lang.solved} solved
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--ds-gray-200)]">
                <div
                  className="h-full rounded-full bg-[var(--ds-gray-1000)]"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
