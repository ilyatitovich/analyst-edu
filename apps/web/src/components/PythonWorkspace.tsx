import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CheckResult } from '@analyst-edu/shared';
import { CheckDiff } from './CheckDiff';
import { SqlEditor } from './SqlEditor';
import { api, type PublicTaskDetail } from '../lib/api';
import { initPyodide, runPython } from '../lib/pyodide-client';

const DEFAULT_CODE = `import pandas as pd

# Tables are available as /data/<table>.csv after Run loads them.
# Assign your answer to the expected variable.
`;

export function PythonWorkspace({ task }: { task: PublicTaskDetail }) {
  const queryClient = useQueryClient();
  const expected = task.check.expected_variable ?? 'result';
  const [code, setCode] = useState(task.starterCode || DEFAULT_CODE);
  const [stdout, setStdout] = useState('');
  const [answerPreview, setAnswerPreview] = useState<string | null>(null);
  const [check, setCheck] = useState<CheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = useMutation({
    mutationFn: api.submit,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['progress', 'me'] });
    },
  });

  async function loadTables(): Promise<{ name: string; csv: string }[]> {
    if (!task.dataset) return [];
    const schema = await api.getDatasetSchema(task.dataset);
    const tables: { name: string; csv: string }[] = [];
    for (const table of schema.tables) {
      const exported = await api.exportTableCsv(task.dataset, table.name);
      // API returns JSON with csv field
      tables.push({ name: table.name, csv: exported.csv });
    }
    return tables;
  }

  async function onRun() {
    setBusy(true);
    setError(null);
    setCheck(null);
    try {
      await initPyodide();
      const tables = await loadTables();
      const { answer, stdout: out } = await runPython({
        code,
        expectedVariable: expected,
        tables,
      });
      setStdout(out);
      setAnswerPreview(JSON.stringify(answer, null, 2));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function onSubmit() {
    setBusy(true);
    setError(null);
    try {
      await initPyodide();
      const tables = await loadTables();
      const { answer, stdout: out } = await runPython({
        code,
        expectedVariable: expected,
        tables,
      });
      setStdout(out);
      setAnswerPreview(JSON.stringify(answer, null, 2));
      const response = await submit.mutateAsync({
        kind: 'python',
        taskId: task.id,
        answer,
        code,
      });
      setCheck(response.check);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <p className="text-sm text-slate-600">
        Pyodide runtime · expected variable{' '}
        <code className="rounded bg-slate-100 px-1">{expected}</code>
        {task.dataset ? (
          <>
            {' '}
            · dataset <code className="rounded bg-slate-100 px-1">{task.dataset}</code>
          </>
        ) : null}
      </p>
      <div className="min-h-[280px] flex-1 overflow-hidden rounded-lg border border-slate-200">
        <SqlEditor
          value={code}
          onChange={setCode}
          language="python"
          path="solution.py"
          height="100%"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => void onRun()}
          className="rounded-md bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900 disabled:opacity-60"
        >
          {busy ? 'Running…' : 'Run'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void onSubmit()}
          className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
        >
          Submit
        </button>
      </div>
      {error ? <p className="text-sm text-rose-700">{error}</p> : null}
      {stdout ? (
        <pre className="max-h-40 overflow-auto rounded-md bg-slate-950 p-3 text-xs text-slate-100">
          {stdout}
        </pre>
      ) : null}
      {answerPreview ? (
        <div>
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            {expected}
          </p>
          <pre className="mt-1 max-h-48 overflow-auto rounded-md border border-slate-200 bg-white p-3 text-xs text-slate-800">
            {answerPreview}
          </pre>
        </div>
      ) : null}
      {check ? <CheckDiff check={check} /> : null}
    </div>
  );
}
