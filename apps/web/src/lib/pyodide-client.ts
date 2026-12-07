import type { PyodideRequest, PyodideResponse } from './pyodide-worker';

type Pending = {
  resolve: (value: PyodideResponse) => void;
  reject: (error: Error) => void;
};

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, Pending>();

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./pyodide-worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (event: MessageEvent<PyodideResponse>) => {
      const msg = event.data;
      const wait = pending.get(msg.id);
      if (!wait) return;
      pending.delete(msg.id);
      wait.resolve(msg);
    };
    worker.onerror = (event) => {
      for (const [id, wait] of pending) {
        pending.delete(id);
        wait.reject(new Error(event.message || 'Pyodide worker failed'));
      }
    };
  }
  return worker;
}

function call(request: PyodideRequest): Promise<PyodideResponse> {
  const w = getWorker();
  return new Promise((resolve, reject) => {
    pending.set(request.id, { resolve, reject });
    w.postMessage(request);
  });
}

export async function initPyodide(): Promise<void> {
  const response = await call({ id: nextId++, type: 'init' });
  if (response.type === 'error') {
    throw new Error(response.message);
  }
}

export async function runPython(opts: {
  code: string;
  expectedVariable: string;
  tables: { name: string; csv: string }[];
}): Promise<{ answer: unknown; stdout: string }> {
  const response = await call({
    id: nextId++,
    type: 'run',
    code: opts.code,
    expectedVariable: opts.expectedVariable,
    tables: opts.tables,
  });
  if (response.type === 'error') {
    throw new Error(response.message);
  }
  if (response.type !== 'result') {
    throw new Error('Unexpected Pyodide response');
  }
  return { answer: response.answer, stdout: response.stdout };
}
