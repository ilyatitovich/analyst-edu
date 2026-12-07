import type { PyodideRequest, PyodideResponse } from './pyodide-worker';

type Pending = {
  resolve: (value: PyodideResponse) => void;
  reject: (error: Error) => void;
};

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, Pending>();
let interruptBuffer: Uint8Array | null = null;

function canUseSharedArrayBuffer(): boolean {
  try {
    return typeof SharedArrayBuffer !== 'undefined' && crossOriginIsolated;
  } catch {
    return false;
  }
}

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

async function ensureInterruptBuffer(): Promise<void> {
  if (interruptBuffer || !canUseSharedArrayBuffer()) return;
  interruptBuffer = new Uint8Array(new SharedArrayBuffer(1));
  await call({
    id: nextId++,
    type: 'setInterruptBuffer',
    interruptBuffer,
  });
}

export async function initPyodide(): Promise<void> {
  const response = await call({ id: nextId++, type: 'init' });
  if (response.type === 'error') {
    throw new Error(response.message);
  }
  await ensureInterruptBuffer();
}

export async function restartPyodide(): Promise<void> {
  if (worker) {
    worker.terminate();
    worker = null;
  }
  for (const [id, wait] of pending) {
    pending.delete(id);
    wait.reject(new Error('Kernel restarted'));
  }
  interruptBuffer = null;
  const response = await call({ id: nextId++, type: 'restart' });
  if (response.type === 'error') {
    throw new Error(response.message);
  }
  await ensureInterruptBuffer();
}

/**
 * Interrupt running Python. Prefer SharedArrayBuffer SIGINT when
 * cross-origin isolated; otherwise terminate the worker.
 */
export function interruptPyodide(): void {
  if (interruptBuffer && canUseSharedArrayBuffer()) {
    interruptBuffer[0] = 2; // SIGINT
    return;
  }
  if (worker) {
    worker.terminate();
    worker = null;
  }
  interruptBuffer = null;
  for (const [id, wait] of pending) {
    pending.delete(id);
    wait.reject(new Error('Kernel interrupted'));
  }
}

export type PythonRunResult = {
  answer: unknown;
  stdout: string;
  displays?: unknown[];
  charts?: unknown[];
  images?: string[];
  functionResults?: unknown[];
};

export async function runPython(opts: {
  code: string;
  expectedVariable?: string;
  expectedFunction?: string;
  functionInputs?: unknown[];
  tables?: { name: string; csv: string }[];
  /** Kata mode: false. Notebook mode: true (default). */
  persistGlobals?: boolean;
  packages?: string[];
}): Promise<PythonRunResult> {
  if (interruptBuffer) {
    interruptBuffer[0] = 0;
  }
  const response = await call({
    id: nextId++,
    type: 'run',
    code: opts.code,
    expectedVariable: opts.expectedVariable,
    expectedFunction: opts.expectedFunction,
    functionInputs: opts.functionInputs,
    tables: opts.tables,
    persistGlobals: opts.persistGlobals,
    packages: opts.packages,
  });
  if (response.type === 'error') {
    throw new Error(response.message);
  }
  if (response.type !== 'result') {
    throw new Error('Unexpected Pyodide response');
  }
  return {
    answer: response.answer,
    stdout: response.stdout,
    displays: response.displays,
    charts: response.charts,
    images: response.images,
    functionResults: response.functionResults,
  };
}
