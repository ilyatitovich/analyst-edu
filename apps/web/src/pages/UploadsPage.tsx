import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, api } from '../lib/api';

export function UploadsPage() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [csv, setCsv] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const me = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: api.me,
    retry: false,
  });
  const loggedIn = !(
    me.isError &&
    me.error instanceof ApiError &&
    me.error.status === 401
  );

  const mine = useQuery({
    queryKey: ['uploads', 'mine'],
    queryFn: api.listMyUploads,
    enabled: loggedIn && Boolean(me.data),
  });
  const pub = useQuery({
    queryKey: ['uploads', 'public'],
    queryFn: api.listPublicUploads,
  });

  const upload = useMutation({
    mutationFn: api.uploadCsv,
    onSuccess: () => {
      setCsv('');
      setTitle('');
      setSlug('');
      void queryClient.invalidateQueries({ queryKey: ['uploads'] });
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : String(err));
    },
  });

  const remove = useMutation({
    mutationFn: api.deleteUpload,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['uploads'] });
    },
  });

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
        Dataset uploads
      </h1>
      <p className="mt-2 text-slate-600">
        Upload a CSV into your private Postgres schema (<code>u_*</code>). Use
        that schema name as the dataset in the playground.
      </p>

      {!loggedIn || !me.data ? (
        <p className="mt-6 text-sm text-amber-800">Sign in to upload datasets.</p>
      ) : (
        <form
          className="mt-6 space-y-3 rounded-xl border border-slate-200 bg-white p-5"
          onSubmit={(event) => {
            event.preventDefault();
            setError(null);
            upload.mutate({ title, slug, csv, isPublic });
          }}
        >
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Title</span>
            <input
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Slug</span>
            <input
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              pattern="^[a-z][a-z0-9_]*$"
              required
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-700">CSV file</span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="mt-1 block w-full text-sm text-slate-700 file:me-3 file:rounded-md file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setError(null);
                if (!slug) {
                  const base = file.name
                    .replace(/\.csv$/i, '')
                    .toLowerCase()
                    .replace(/[^a-z0-9_]+/g, '_')
                    .replace(/^([^a-z])/, 'd$1');
                  setSlug(base || 'train');
                }
                if (!title) {
                  setTitle(file.name.replace(/\.csv$/i, '') || 'train');
                }
                const reader = new FileReader();
                reader.onload = () => {
                  setCsv(String(reader.result ?? ''));
                };
                reader.onerror = () => {
                  setError('Could not read that file');
                };
                reader.readAsText(file);
              }}
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-700">
              CSV text {csv ? `(${csv.length.toLocaleString()} chars loaded)` : ''}
            </span>
            <textarea
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs"
              rows={8}
              value={csv}
              onChange={(e) => setCsv(e.target.value)}
              required
              placeholder="Or paste CSV here (header row + data rows)"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
            />
            Make public
          </label>
          {error ? <p className="text-sm text-rose-700">{error}</p> : null}
          <button
            type="submit"
            disabled={upload.isPending}
            className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {upload.isPending ? 'Uploading…' : 'Upload'}
          </button>
        </form>
      )}

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-slate-900">Your datasets</h2>
        <ul className="mt-3 space-y-2">
          {(mine.data ?? []).map((ds) => (
            <li
              key={ds.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm"
            >
              <div>
                <p className="font-medium text-slate-900">{ds.title}</p>
                <p className="font-mono text-xs text-slate-500">
                  {ds.schemaName}.{ds.tableName} · {ds.rowCount} rows
                </p>
              </div>
              <button
                type="button"
                className="text-rose-700 hover:underline"
                onClick={() => remove.mutate(ds.id)}
              >
                Delete
              </button>
            </li>
          ))}
          {mine.data?.length === 0 ? (
            <li className="text-sm text-slate-500">No uploads yet.</li>
          ) : null}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-slate-900">Public uploads</h2>
        <ul className="mt-3 space-y-2">
          {(pub.data ?? []).map((ds) => (
            <li
              key={ds.id}
              className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm"
            >
              <p className="font-medium text-slate-900">{ds.title}</p>
              <p className="font-mono text-xs text-slate-500">
                {ds.schemaName}.{ds.tableName}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
