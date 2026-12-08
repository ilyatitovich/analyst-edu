import { useMemo, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useRovingFocus } from '../hooks/useRovingFocus';
import { useCommand, usePageScopes } from '../keyboard';
import { ApiError, api } from '../lib/api';
import { Kbd } from '../components/Kbd';

export function CheatsheetsListPage() {
  usePageScopes(['cheatsheets', 'list']);
  const navigate = useNavigate();
  const searchRef = useRef<HTMLInputElement>(null);
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';

  const sheets = useQuery({
    queryKey: ['cheatsheets', 'list'],
    queryFn: api.listCheatsheets,
  });

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const rows = sheets.data ?? [];
    if (!needle) return rows;
    return rows.filter((sheet) => {
      const hay = [
        sheet.title,
        sheet.description,
        sheet.slug,
        ...sheet.tags,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(needle);
    });
  }, [q, sheets.data]);

  const roving = useRovingFocus({
    count: list.length,
    onActivate: (index) => {
      const sheet = list[index];
      if (sheet) void navigate(`/cheatsheets/${sheet.slug}`);
    },
  });

  useCommand('cheatsheets.focusSearch', () => {
    searchRef.current?.focus();
    searchRef.current?.select();
  });

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <p className="text-sm font-semibold tracking-[0.2em] text-teal-700 uppercase">
        Reference
      </p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight text-slate-900">
        Cheat sheets
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-slate-600">
        Dense syntax and formulas for SQL, Python, statistics, and
        spreadsheets. Press <Kbd commandId="cheatsheets.focusSearch" /> to
        focus search.
      </p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="flex min-w-[12rem] flex-1 flex-col gap-1 text-sm">
          <span className="font-medium text-slate-700">Search</span>
          <input
            ref={searchRef}
            type="search"
            value={q}
            onChange={(event) => {
              const next = new URLSearchParams(params);
              const value = event.target.value;
              if (value) next.set('q', value);
              else next.delete('q');
              setParams(next, { replace: true });
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown' && list.length > 0) {
                event.preventDefault();
                roving.setActiveIndex(0);
                requestAnimationFrame(() => {
                  const first = document.querySelector<HTMLElement>(
                    '[data-cheatsheet-row="0"]',
                  );
                  first?.focus();
                });
              }
            }}
            placeholder="windows, pandas, confidence interval…"
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
          />
        </label>
      </div>

      {sheets.isError ? (
        <p className="mt-6 text-sm text-rose-700">
          {sheets.error instanceof ApiError
            ? sheets.error.message
            : 'Could not load cheat sheets.'}
        </p>
      ) : null}

      <ul
        className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white/90"
        role="listbox"
        aria-label="Cheat sheets"
      >
        {sheets.isLoading ? (
          <li className="px-5 py-8 text-sm text-slate-500">
            Loading cheat sheets…
          </li>
        ) : list.length === 0 ? (
          <li className="px-5 py-8 text-sm text-slate-500">
            No cheat sheets match this search.
          </li>
        ) : (
          list.map((sheet, index) => {
            const props = roving.getItemProps(index);
            return (
              <li key={sheet.slug} role="none">
                <Link
                  {...props}
                  data-cheatsheet-row={index}
                  role="option"
                  aria-selected={roving.activeIndex === index}
                  to={`/cheatsheets/${sheet.slug}`}
                  className="block px-5 py-4 transition hover:bg-teal-50/60 outline-none"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-lg font-semibold text-slate-900">
                      {sheet.title}
                    </h2>
                    <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                      Practice · {sheet.trackSlug}
                    </p>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                    {sheet.description}
                  </p>
                  {sheet.tags.length > 0 ? (
                    <p className="mt-2 flex flex-wrap gap-1.5">
                      {sheet.tags.map((value) => (
                        <span
                          key={value}
                          className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                        >
                          {value}
                        </span>
                      ))}
                    </p>
                  ) : null}
                </Link>
              </li>
            );
          })
        )}
      </ul>
    </main>
  );
}
