import type { PublicTask } from '@analyst-edu/shared';

const sampleTask: PublicTask = {
  id: 'sql-group-by-007',
  skill: 'group-by',
  kind: 'kata',
  difficulty: 2,
  dataset: 'ecommerce',
  dialects: ['postgres', 'clickhouse'],
  title: 'Revenue per category in 2025',
  prompt: 'Return revenue per category for 2025.',
  theory_refs: ['group-by/having'],
  hints: ['Filter before aggregating'],
  check: {
    mode: 'resultset',
    order_sensitive: false,
    float_epsilon: 0.01,
    hidden_variants: ['ecommerce_v2'],
  },
};

export default function App() {
  return (
    <main className="mx-auto flex min-h-svh max-w-3xl flex-col justify-center gap-6 px-6 py-16">
      <p className="text-sm font-semibold tracking-[0.2em] text-teal-700 uppercase">
        Analyst Edu
      </p>
      <h1 className="text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
        Practice analyst SQL on real datasets.
      </h1>
      <p className="max-w-2xl text-lg text-slate-600">
        Phase 0 scaffold is live: React + Vite + Tailwind on the web, NestJS for
        the API, and shared Zod types across the monorepo.
      </p>
      <div className="rounded-xl border border-slate-200 bg-white/80 p-5 shadow-sm backdrop-blur">
        <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
          Sample shared task
        </p>
        <p className="mt-2 text-lg font-medium text-slate-900">{sampleTask.title}</p>
        <p className="mt-1 text-sm text-slate-600">
          {sampleTask.id} · {sampleTask.dataset} · {sampleTask.dialects.join(', ')}
        </p>
      </div>
    </main>
  );
}
