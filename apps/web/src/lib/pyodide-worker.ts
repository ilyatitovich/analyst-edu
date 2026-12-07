/// <reference lib="webworker" />

export type PyodideRequest =
  | { id: number; type: 'init' }
  | {
      id: number;
      type: 'run';
      code: string;
      expectedVariable: string;
      tables: { name: string; csv: string }[];
    };

export type PyodideResponse =
  | { id: number; type: 'ready' }
  | { id: number; type: 'result'; answer: unknown; stdout: string }
  | { id: number; type: 'error'; message: string };

declare const loadPyodide: (opts: {
  indexURL: string;
}) => Promise<PyodideInterface>;

interface PyodideInterface {
  loadPackage: (names: string | string[]) => Promise<void>;
  runPythonAsync: (code: string) => Promise<unknown>;
  globals: {
    get: (name: string) => { toJs: (opts?: { dict_converter?: typeof Object.fromEntries }) => unknown } | unknown;
  };
  FS: {
    mkdirTree: (path: string) => void;
    writeFile: (path: string, data: string) => void;
  };
  setStdout: (opts: { batched: (text: string) => void }) => void;
}

const PYODIDE_INDEX = 'https://cdn.jsdelivr.net/pyodide/v0.27.4/full/';

let pyodide: PyodideInterface | null = null;
let initPromise: Promise<void> | null = null;

async function ensurePyodide(onStdout: (text: string) => void): Promise<PyodideInterface> {
  if (pyodide) {
    return pyodide;
  }
  if (!initPromise) {
    initPromise = (async () => {
      importScripts(`${PYODIDE_INDEX}pyodide.js`);
      const instance = await loadPyodide({ indexURL: PYODIDE_INDEX });
      await instance.loadPackage(['pandas', 'numpy', 'scipy', 'micropip']);
      instance.setStdout({ batched: onStdout });
      pyodide = instance;
    })();
  }
  await initPromise;
  return pyodide!;
}

self.onmessage = async (event: MessageEvent<PyodideRequest>) => {
  const msg = event.data;
  try {
    if (msg.type === 'init') {
      const chunks: string[] = [];
      await ensurePyodide((text) => {
        chunks.push(text);
      });
      const response: PyodideResponse = { id: msg.id, type: 'ready' };
      self.postMessage(response);
      return;
    }

    if (msg.type === 'run') {
      const stdout: string[] = [];
      const runtime = await ensurePyodide((text) => {
        stdout.push(text);
      });
      runtime.FS.mkdirTree('/data');
      for (const table of msg.tables) {
        runtime.FS.writeFile(`/data/${table.name}.csv`, table.csv);
      }
      await runtime.runPythonAsync(msg.code);
      const handle = runtime.globals.get(msg.expectedVariable);
      if (handle === undefined || handle === null) {
        throw new Error(
          `Variable "${msg.expectedVariable}" was not defined after running the code`,
        );
      }
      const answer =
        typeof handle === 'object' &&
        handle !== null &&
        'toJs' in handle &&
        typeof (handle as { toJs: unknown }).toJs === 'function'
          ? (handle as { toJs: (o?: object) => unknown }).toJs({
              dict_converter: Object.fromEntries,
            })
          : handle;
      const response: PyodideResponse = {
        id: msg.id,
        type: 'result',
        answer,
        stdout: stdout.join(''),
      };
      self.postMessage(response);
    }
  } catch (error) {
    const response: PyodideResponse = {
      id: msg.id,
      type: 'error',
      message: error instanceof Error ? error.message : String(error),
    };
    self.postMessage(response);
  }
};
