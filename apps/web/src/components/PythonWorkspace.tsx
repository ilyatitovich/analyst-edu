import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CheckResult } from '@analyst-edu/shared';
import { CheckDiff } from './CheckDiff';
import { useNextTask } from '../hooks/useNextTask';
import { SqlEditor } from './SqlEditor';
import { VegaChart } from './VegaChart';
import { api, type PublicTaskDetail } from '../lib/api';
import {
  initPyodide,
  interruptPyodide,
  restartPyodide,
  runPython,
} from '../lib/pyodide-client';

const DEFAULT_CODE = `import pandas as pd
import edu

# Prefer edu.load("table") — CSVs are also at /data/<table>.csv
# Assign your answer to the expected variable.
`;

export function PythonWorkspace({
  task,
  attemptId,
}: {
  task: PublicTaskDetail;
  attemptId?: string;
}) {
  const queryClient = useQueryClient();
  const nextTask = useNextTask(task.skillSlug, task.id, !attemptId);
  const expected = task.check.expected_variable ?? 'result';
  const expectedFn = task.check.expected_function;
  const isFunction = task.check.mode === 'function';
  const isChart = task.check.mode === 'chart';
  const [code, setCode] = useState(task.starterCode || DEFAULT_CODE);
  const [stdout, setStdout] = useState('');
  const [answerPreview, setAnswerPreview] = useState<string | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [charts, setCharts] = useState<Record<string, unknown>[]>([]);
  const [check, setCheck] = useState<CheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = useMutation({
    mutationFn: api.submit,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['progress', 'me'] });
    },
  });

  async function loadTables(
    datasetSlug: string,
  ): Promise<{ name: string; csv: string }[]> {
    const schema = await api.getDatasetSchema(datasetSlug);
    const tables: { name: string; csv: string }[] = [];
    for (const table of schema.tables) {
      const exported = await api.exportTableCsv(datasetSlug, table.name);
      tables.push({ name: table.name, csv: exported.csv });
    }
    return tables;
  }

  async function runAgainstDataset(datasetSlug: string | null) {
    const tables = datasetSlug ? await loadTables(datasetSlug) : [];
    return runPython({
      code,
      expectedVariable: isFunction || isChart ? undefined : expected,
      expectedFunction: isFunction ? expectedFn : undefined,
      functionInputs: isFunction
        ? (task.tests?.cases.map((c) => c.input) ?? [])
        : undefined,
      tables,
      persistGlobals: false,
    });
  }

  async function onRun() {
    setBusy(true);
    setError(null);
    setCheck(null);
    try {
      await initPyodide();
      const { answer, stdout: out, images: imgs, charts: ch } =
        await runAgainstDataset(task.dataset);
      setStdout(out);
      setAnswerPreview(JSON.stringify(answer, null, 2));
      setImages(imgs ?? []);
      setCharts((ch as Record<string, unknown>[]) ?? []);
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

      if (isFunction) {
        const { functionResults, stdout: out } = await runAgainstDataset(
          task.dataset,
        );
        setStdout(out);
        const results: Record<string, unknown> = {};
        (task.tests?.cases ?? []).forEach((c, i) => {
          results[c.id] = functionResults?.[i] ?? null;
        });
        const response = await submit.mutateAsync({
          kind: 'function',
          taskId: task.id,
          results,
          code,
          attemptId,
        });
        setCheck(response.check);
        return;
      }

      if (isChart) {
        const { answer, stdout: out, charts: ch, images: imgs } =
          await runAgainstDataset(task.dataset);
        setStdout(out);
        setImages(imgs ?? []);
        setCharts((ch as Record<string, unknown>[]) ?? []);
        const chartPayload =
          (ch && ch.length > 0 ? ch[ch.length - 1] : answer) ?? null;
        setAnswerPreview(JSON.stringify(chartPayload, null, 2));
        const response = await submit.mutateAsync({
          kind: 'chart',
          taskId: task.id,
          chart: chartPayload,
          code,
          attemptId,
        });
        setCheck(response.check);
        return;
      }

      // Variable mode: run default + each hidden variant.
      const variants = [
        task.dataset,
        ...(task.check.hidden_variants ?? []),
      ].filter(Boolean) as string[];
      const unique = [...new Set(variants)];
      const answers: Record<string, unknown> = {};
      let out = '';
      for (const variant of unique.length ? unique : [null]) {
        const result = await runAgainstDataset(variant);
        out += result.stdout;
        const key =
          !variant || variant === task.dataset
            ? 'default'
            : variant.endsWith('_v2')
              ? 'v2'
              : variant;
        answers[key] = result.answer;
        if (key === 'default') {
          setAnswerPreview(JSON.stringify(result.answer, null, 2));
          setImages(result.images ?? []);
          setCharts((result.charts as Record<string, unknown>[]) ?? []);
        }
      }
      setStdout(out);
      const response = await submit.mutateAsync({
        kind: 'python',
        taskId: task.id,
        answer: answers.default,
        answers,
        code,
        attemptId,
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
        Pyodide runtime
        {isFunction ? (
          <>
            {' '}
            · function{' '}
            <code className="rounded bg-slate-100 px-1">{expectedFn}</code>
          </>
        ) : isChart ? (
          <> · chart mode (call <code className="rounded bg-slate-100 px-1">edu.chart(...)</code>)</>
        ) : (
          <>
            {' '}
            · expected variable{' '}
            <code className="rounded bg-slate-100 px-1">{expected}</code>
          </>
        )}
        {task.dataset ? (
          <>
            {' '}
            · dataset <code className="rounded bg-slate-100 px-1">{task.dataset}</code>
          </>
        ) : null}
      </p>
      <SqlEditor
        value={code}
        onChange={setCode}
        language="python"
        path="solution.py"
        height="320px"
      />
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
        <button
          type="button"
          onClick={() => interruptPyodide()}
          className="rounded-md border border-amber-300 px-4 py-2 text-sm font-medium text-amber-900 hover:bg-amber-50"
        >
          Interrupt
        </button>
        <button
          type="button"
          onClick={() => void restartPyodide()}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Restart kernel
        </button>
      </div>
      {error ? <p className="text-sm text-rose-700">{error}</p> : null}
      {stdout ? (
        <pre className="max-h-40 overflow-auto rounded-md bg-slate-950 p-3 text-xs text-slate-100">
          {stdout}
        </pre>
      ) : null}
      {images.map((src, i) => (
        <img
          key={i}
          src={src}
          alt={`Figure ${i + 1}`}
          className="max-h-80 rounded-md border border-slate-200 bg-white"
        />
      ))}
      {charts.map((spec, i) =>
        spec.vegaLite ? (
          <VegaChart key={i} spec={spec.vegaLite as Record<string, unknown>} />
        ) : null,
      )}
      {answerPreview ? (
        <div>
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            {isChart ? 'chart' : expected}
          </p>
          <pre className="mt-1 max-h-48 overflow-auto rounded-md border border-slate-200 bg-white p-3 text-xs text-slate-800">
            {answerPreview}
          </pre>
        </div>
      ) : null}
      {check ? <CheckDiff check={check} nextTask={nextTask} /> : null}
    </div>
  );
}
