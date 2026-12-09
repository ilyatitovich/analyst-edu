import { useMemo } from 'react';
import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Markdown, slugifyHeading } from '../components/Markdown';
import { PageTitle } from '../components/PageTitle';
import { usePageScopes } from '../keyboard';
import { ApiError, api } from '../lib/api';

function extractToc(bodyMd: string): { id: string; title: string }[] {
  const toc: { id: string; title: string }[] = [];
  const seen = new Map<string, number>();
  for (const line of bodyMd.split('\n')) {
    const match = /^##\s+(.+?)\s*$/.exec(line);
    if (!match) continue;
    const title = match[1]!.replace(/#+$/, '').trim();
    if (!title) continue;
    let id = slugifyHeading(title);
    const count = seen.get(id) ?? 0;
    seen.set(id, count + 1);
    if (count > 0) {
      id = `${id}-${count + 1}`;
    }
    toc.push({ id, title });
  }
  return toc;
}

export function CheatsheetDetailPage() {
  usePageScopes(['cheatsheets']);
  const { slug = '' } = useParams();
  const sheet = useQuery({
    queryKey: ['cheatsheets', 'detail', slug],
    queryFn: () => api.getCheatsheet(slug),
    enabled: Boolean(slug),
  });

  const toc = useMemo(
    () => (sheet.data ? extractToc(sheet.data.bodyMd) : []),
    [sheet.data],
  );

  if (sheet.isLoading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-slate-500">Loading cheat sheet…</p>
      </main>
    );
  }

  if (sheet.isError || !sheet.data) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-rose-700">
          {sheet.error instanceof ApiError
            ? sheet.error.message
            : 'Cheat sheet not found.'}
        </p>
        <Link
          to="/cheatsheets"
          className="mt-4 inline-block text-teal-700 hover:underline"
        >
          Back to cheat sheets
        </Link>
      </main>
    );
  }

  const data = sheet.data;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageTitle title={data.title} />
      <p className="text-sm font-medium text-teal-700">
        <Link to="/cheatsheets" className="hover:underline">
          Cheat sheets
        </Link>
        <span aria-hidden="true"> / </span>
        {data.title}
      </p>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            {data.title}
          </h1>
          <p className="mt-2 max-w-2xl text-slate-600">{data.description}</p>
        </div>
        <Link
          to={`/learn/${encodeURIComponent(data.trackSlug)}`}
          className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          Practice track
        </Link>
      </div>

      {data.tags.length > 0 ? (
        <p className="mt-4 flex flex-wrap gap-1.5">
          {data.tags.map((value) => (
            <span
              key={value}
              className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
            >
              {value}
            </span>
          ))}
        </p>
      ) : null}

      <div className="mt-10 grid gap-10 lg:grid-cols-[14rem_minmax(0,1fr)]">
        {toc.length > 0 ? (
          <nav
            aria-label="On this page"
            className="lg:sticky lg:top-24 lg:self-start"
          >
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              On this page
            </p>
            <ul className="mt-3 space-y-1.5 text-sm">
              {toc.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="text-slate-600 hover:text-teal-800 hover:underline"
                  >
                    {item.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : (
          <div className="hidden lg:block" />
        )}

        <article className="min-w-0 rounded-xl border border-slate-200 bg-white/90 p-6 sm:p-8">
          <Markdown>{data.bodyMd}</Markdown>
          <div className="mt-10 border-t border-slate-200 pt-6">
            <Link
              to={`/learn/${encodeURIComponent(data.trackSlug)}`}
              className="inline-flex rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              Practice {data.title} track
            </Link>
          </div>
        </article>
      </div>
    </main>
  );
}
