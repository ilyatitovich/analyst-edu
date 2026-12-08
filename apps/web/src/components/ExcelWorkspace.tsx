import { useMemo, useState } from 'react';
import { HyperFormula } from 'hyperformula';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CheckResult } from '@analyst-edu/shared';
import { CheckDiff } from './CheckDiff';
import { useNextTask } from '../hooks/useNextTask';
import { api, type PublicTaskDetail } from '../lib/api';

type SheetSeed = Record<string, string | number>;

function seedForTask(taskId: string): SheetSeed {
  if (taskId === 'excel-002') {
    return {
      A2: 'a',
      A3: 'b',
      A4: 'a',
      A5: 'b',
      B2: 10,
      B3: 20,
      B4: 30,
      B5: 40,
      C6: '',
    };
  }
  return {
    B2: 10,
    B3: 20,
    B4: 30,
    B5: 40,
    B6: '',
  };
}

function parseA1(addr: string): { row: number; col: number } {
  const match = /^([A-Z]+)(\d+)$/.exec(addr.toUpperCase());
  if (!match) {
    throw new Error(`Invalid cell ${addr}`);
  }
  const col = match[1]!.charCodeAt(0) - 65;
  const row = Number(match[2]) - 1;
  return { row, col };
}

export function ExcelWorkspace({ task }: { task: PublicTaskDetail }) {
  const queryClient = useQueryClient();
  const nextTask = useNextTask(task.skillSlug, task.id);
  const expected = (task.check.expected_variable ?? 'B6').toUpperCase();
  const seed = useMemo(() => seedForTask(task.id), [task.id]);
  const [cells, setCells] = useState<SheetSeed>(() => ({
    ...seed,
    [expected]: seed[expected] ?? '',
  }));
  const [check, setCheck] = useState<CheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [computed, setComputed] = useState<unknown>(null);

  const submit = useMutation({
    mutationFn: api.submit,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['progress', 'me'] });
    },
  });

  function evaluate(): unknown {
    const grid: (string | number | boolean | null)[][] = Array.from(
      { length: 12 },
      () => Array.from({ length: 8 }, () => null),
    );
    for (const [addr, value] of Object.entries(cells)) {
      const { row, col } = parseA1(addr);
      grid[row]![col] = value === '' ? null : value;
    }
    // HyperFormula 3.x is GPL-3.0; v4+ requires a commercial key.
    const built = HyperFormula.buildFromArray(grid, { licenseKey: 'gpl-v3' });
    const { row, col } = parseA1(expected);
    return built.getCellValue({ sheet: 0, col, row });
  }

  function onCheckLocal() {
    setError(null);
    try {
      setComputed(evaluate());
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function onSubmit() {
    setError(null);
    try {
      const value = evaluate();
      setComputed(value);
      const response = await submit.mutateAsync({
        kind: 'excel',
        taskId: task.id,
        answer: value,
        code: JSON.stringify(cells),
      });
      setCheck(response.check);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  const editableAddrs = Object.keys(cells).sort();

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <p className="text-sm text-slate-600">
        HyperFormula sheet · submit value of{' '}
        <code className="rounded bg-slate-100 px-1">{expected}</code>
      </p>
      <div className="overflow-auto rounded-lg border border-slate-200">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-left text-xs text-slate-500">
              <th className="px-3 py-2">Cell</th>
              <th className="px-3 py-2">Value / formula</th>
            </tr>
          </thead>
          <tbody>
            {editableAddrs.map((addr) => (
              <tr key={addr} className="border-t border-slate-100">
                <td className="px-3 py-2 font-mono text-xs">{addr}</td>
                <td className="px-3 py-2">
                  <input
                    className="w-full rounded border border-slate-300 px-2 py-1 font-mono text-sm"
                    value={String(cells[addr] ?? '')}
                    onChange={(event) =>
                      setCells((prev) => ({
                        ...prev,
                        [addr]:
                          event.target.value.startsWith('=') ||
                          Number.isNaN(Number(event.target.value)) ||
                          event.target.value.trim() === ''
                            ? event.target.value
                            : Number(event.target.value),
                      }))
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onCheckLocal}
          className="rounded-md bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900"
        >
          Calculate
        </button>
        <button
          type="button"
          onClick={() => void onSubmit()}
          className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          Submit
        </button>
      </div>
      {computed !== null && computed !== undefined ? (
        <p className="text-sm text-slate-700">
          {expected} ={' '}
          <code className="rounded bg-slate-100 px-1">{String(computed)}</code>
        </p>
      ) : null}
      {error ? <p className="text-sm text-rose-700">{error}</p> : null}
      {check ? <CheckDiff check={check} nextTask={nextTask} /> : null}
    </div>
  );
}
