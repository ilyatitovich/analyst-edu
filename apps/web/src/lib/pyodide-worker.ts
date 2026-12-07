/// <reference lib="webworker" />

export type PyodideRequest =
  | { id: number; type: 'init' }
  | {
      id: number;
      type: 'setInterruptBuffer';
      interruptBuffer: Uint8Array;
    }
  | {
      id: number;
      type: 'run';
      code: string;
      expectedVariable?: string;
      expectedFunction?: string;
      functionInputs?: unknown[];
      tables?: { name: string; csv: string }[];
      /** When false, wipe globals before run (kata mode). Default true for notebooks. */
      persistGlobals?: boolean;
      packages?: string[];
    }
  | { id: number; type: 'restart' };

export type PyodideResponse =
  | { id: number; type: 'ready' }
  | {
      id: number;
      type: 'result';
      answer: unknown;
      stdout: string;
      displays?: unknown[];
      charts?: unknown[];
      images?: string[];
      functionResults?: unknown[];
    }
  | { id: number; type: 'error'; message: string };

type LoadPyodide = (opts?: { indexURL?: string }) => Promise<PyodideInterface>;

interface PyodideInterface {
  loadPackage: (names: string | string[]) => Promise<void>;
  loadPackagesFromImports: (code: string) => Promise<void>;
  runPythonAsync: (code: string, opts?: { globals?: unknown }) => Promise<unknown>;
  setInterruptBuffer: (buffer: Uint8Array) => void;
  globals: {
    get: (name: string) => unknown;
    set: (name: string, value: unknown) => void;
  };
  FS: {
    mkdirTree: (path: string) => void;
    writeFile: (path: string, data: string | Uint8Array) => void;
    analyzePath: (path: string) => { exists: boolean };
  };
  setStdout: (opts: { batched: (text: string) => void }) => void;
  setStderr: (opts: { batched: (text: string) => void }) => void;
  pyimport: (name: string) => { install: (pkg: string | string[]) => Promise<void> };
}

/** Current stable CDN release (pyodide npm dist-tag stable-0.29). */
const PYODIDE_INDEX = 'https://cdn.jsdelivr.net/pyodide/v0.29.5/full/';

const EDU_MODULE = `
import json
import io
import base64
from typing import Any

_tables = {}
_displays = []
_charts = []
_images = []

def _reset_outputs():
    global _displays, _charts, _images
    _displays = []
    _charts = []
    _images = []

def register_tables(mapping):
    global _tables
    _tables = dict(mapping)

def load(name: str):
    """Load a registered CSV table as a pandas DataFrame."""
    import pandas as pd
    if name not in _tables:
        raise KeyError(f"Table {name!r} is not available. Available: {sorted(_tables)}")
    return pd.read_csv(io.StringIO(_tables[name]))

def _jsonable(obj: Any) -> Any:
    """Convert pandas / numpy values into JSON-serializable plain data."""
    import math
    import pandas as pd
    if obj is None or isinstance(obj, (str, bool, int)):
        return obj
    if isinstance(obj, float):
        return None if math.isnan(obj) or math.isinf(obj) else obj
    if isinstance(obj, pd.Timestamp):
        return None if pd.isna(obj) else obj.isoformat()
    if isinstance(obj, pd.Timedelta):
        return str(obj)
    if isinstance(obj, dict):
        return {str(k): _jsonable(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [_jsonable(v) for v in obj]
    if hasattr(obj, "item"):
        try:
            return _jsonable(obj.item())
        except Exception:
            pass
    try:
        if pd.isna(obj):
            return None
    except Exception:
        pass
    return str(obj)

def display(obj: Any):
    """Capture a DataFrame / list / dict for the notebook UI."""
    import pandas as pd
    if isinstance(obj, pd.DataFrame):
        head = obj.head(200)
        records = head.astype(object).where(pd.notnull(head), None).to_dict(orient="records")
        _displays.append({
            "type": "dataframe",
            "data": _jsonable(records),
            "columns": [str(c) for c in obj.columns],
        })
    else:
        _displays.append({"type": "json", "data": _jsonable(obj)})
    return obj

def chart(obj: Any):
    """Normalize a matplotlib Figure or Altair chart into a gradable description."""
    desc = _normalize_chart(obj)
    _charts.append(desc)
    return desc

def _normalize_chart(obj: Any) -> dict:
    # Altair / Vega-Lite
    if hasattr(obj, "to_dict"):
        try:
            spec = obj.to_dict()
            mark = spec.get("mark", "point")
            if isinstance(mark, dict):
                mark = mark.get("type", "point")
            enc = spec.get("encoding", {})
            encodings = {}
            for channel in ("x", "y", "color", "facet"):
                if channel in enc:
                    ch = enc[channel]
                    encodings[channel] = {
                        "field": ch.get("field"),
                        "aggregate": ch.get("aggregate"),
                        "type": ch.get("type"),
                        "sort": ch.get("sort") if isinstance(ch.get("sort"), str) else None,
                    }
            return {
                "mark": str(mark),
                "encodings": encodings,
                "title": (spec.get("title") if isinstance(spec.get("title"), str) else None),
                "vegaLite": spec,
            }
        except Exception:
            pass

    # Matplotlib Figure
    try:
        import matplotlib.pyplot as plt
        from matplotlib.figure import Figure
        fig = obj if isinstance(obj, Figure) else plt.gcf()
        ax = fig.axes[0] if fig.axes else None
        mark = "line"
        encodings = {}
        if ax is not None:
            xlabel = ax.get_xlabel() or None
            ylabel = ax.get_ylabel() or None
            title = ax.get_title() or None
            if ax.containers:
                mark = "bar"
            encodings = {
                "x": {"field": xlabel} if xlabel else {},
                "y": {"field": ylabel} if ylabel else {},
            }
            buf = io.BytesIO()
            fig.savefig(buf, format="png", bbox_inches="tight")
            _images.append("data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii"))
            return {"mark": mark, "encodings": encodings, "title": title}
    except Exception:
        pass

    return {"mark": "unknown", "encodings": {}, "title": None}

def capture_figures():
    try:
        import matplotlib.pyplot as plt
        for num in plt.get_fignums():
            fig = plt.figure(num)
            chart(fig)
        plt.close("all")
    except Exception:
        pass

def pop_outputs():
    global _displays, _charts, _images
    out = {
        "displays": list(_displays),
        "charts": list(_charts),
        "images": list(_images),
    }
    _reset_outputs()
    return out
`;

let pyodide: PyodideInterface | null = null;
let initPromise: Promise<void> | null = null;
let kataGlobals: unknown = null;
let pendingInterruptBuffer: Uint8Array | null = null;
/** Shared stdout/stderr buffer — rebound once; cleared at the start of each run. */
const stdoutChunks: string[] = [];

async function ensurePyodide(): Promise<PyodideInterface> {
  if (pyodide) {
    return pyodide;
  }
  if (!initPromise) {
    initPromise = (async () => {
      // Module workers cannot use importScripts(); load the ESM build instead.
      const { loadPyodide } = (await import(
        /* @vite-ignore */ `${PYODIDE_INDEX}pyodide.mjs`
      )) as { loadPyodide: LoadPyodide };
      const instance = await loadPyodide({ indexURL: PYODIDE_INDEX });
      // scipy is large — load on demand via loadPackagesFromImports / micropip.
      await instance.loadPackage(['pandas', 'numpy', 'micropip']);
      instance.setStdout({
        batched: (text) => {
          stdoutChunks.push(text);
        },
      });
      instance.setStderr({
        batched: (text) => {
          stdoutChunks.push(text);
        },
      });
      instance.FS.mkdirTree('/data');
      instance.FS.mkdirTree('/home/pyodide/edu_pkg/edu');
      instance.FS.writeFile(
        '/home/pyodide/edu_pkg/edu/__init__.py',
        EDU_MODULE,
      );
      await instance.runPythonAsync(`
import sys
sys.path.insert(0, "/home/pyodide/edu_pkg")
try:
    import matplotlib
    matplotlib.use("agg")
except Exception:
    pass
`);
      if (pendingInterruptBuffer) {
        instance.setInterruptBuffer(pendingInterruptBuffer);
      }
      pyodide = instance;
    })().catch((error) => {
      initPromise = null;
      pyodide = null;
      throw error;
    });
  }
  await initPromise;
  return pyodide!;
}

async function ensurePackages(
  runtime: PyodideInterface,
  code: string,
  extra: string[] = [],
): Promise<void> {
  try {
    await runtime.loadPackagesFromImports(code);
  } catch {
    // Some pure-python packages need micropip.
  }
  const needed = new Set(extra);
  if (/\bimport\s+altair\b|\bfrom\s+altair\b/.test(code)) {
    needed.add('altair');
  }
  if (/\bimport\s+seaborn\b|\bfrom\s+seaborn\b/.test(code)) {
    needed.add('seaborn');
  }
  if (/\bimport\s+statsmodels\b|\bfrom\s+statsmodels\b/.test(code)) {
    needed.add('statsmodels');
  }
  if (/\bimport\s+sklearn\b|\bfrom\s+sklearn\b/.test(code)) {
    needed.add('scikit-learn');
  }
  if (/\bimport\s+matplotlib\b|\bfrom\s+matplotlib\b/.test(code)) {
    try {
      await runtime.loadPackage('matplotlib');
    } catch {
      // already loaded or unavailable
    }
  }
  if (needed.size > 0) {
    try {
      const micropip = runtime.pyimport('micropip');
      await micropip.install([...needed]);
    } catch (error) {
      // Fall through — user code may still work if package is built-in.
      console.warn('micropip install failed', error);
    }
  }
}

function toJsValue(handle: unknown): unknown {
  if (
    handle &&
    typeof handle === 'object' &&
    'toJs' in handle &&
    typeof (handle as { toJs: unknown }).toJs === 'function'
  ) {
    return (handle as { toJs: (o?: object) => unknown }).toJs({
      dict_converter: Object.fromEntries,
      create_pyproxies: false,
    });
  }
  return handle;
}

/** structuredClone / worker postMessage require plain JSON-like data. */
function toCloneable(value: unknown): unknown {
  const js = toJsValue(value);
  try {
    return JSON.parse(
      JSON.stringify(js, (_key, current) => {
        if (typeof current === 'bigint') return current.toString();
        if (typeof current === 'number' && !Number.isFinite(current)) return null;
        if (
          current &&
          typeof current === 'object' &&
          'toJs' in current &&
          typeof (current as { toJs: unknown }).toJs === 'function'
        ) {
          return toJsValue(current);
        }
        return current;
      }),
    );
  } catch {
    if (js === undefined) return null;
    if (js === null || typeof js !== 'object') return js;
    return String(js);
  }
}

self.onmessage = async (event: MessageEvent<PyodideRequest>) => {
  const msg = event.data;
  try {
    if (msg.type === 'init') {
      await ensurePyodide();
      const response: PyodideResponse = { id: msg.id, type: 'ready' };
      self.postMessage(response);
      return;
    }

    if (msg.type === 'setInterruptBuffer') {
      pendingInterruptBuffer = msg.interruptBuffer;
      if (pyodide) {
        pyodide.setInterruptBuffer(msg.interruptBuffer);
      }
      const response: PyodideResponse = { id: msg.id, type: 'ready' };
      self.postMessage(response);
      return;
    }

    if (msg.type === 'restart') {
      pyodide = null;
      initPromise = null;
      kataGlobals = null;
      stdoutChunks.length = 0;
      await ensurePyodide();
      const response: PyodideResponse = { id: msg.id, type: 'ready' };
      self.postMessage(response);
      return;
    }

    if (msg.type === 'run') {
      stdoutChunks.length = 0;
      const runtime = await ensurePyodide();
      await ensurePackages(runtime, msg.code, msg.packages ?? []);

      runtime.FS.mkdirTree('/data');
      const tableMap: Record<string, string> = {};
      for (const table of msg.tables ?? []) {
        runtime.FS.writeFile(`/data/${table.name}.csv`, table.csv);
        tableMap[table.name] = table.csv;
      }

      const persist = msg.persistGlobals !== false;
      const dictCtor = runtime.globals.get('dict') as
        | ((entries?: unknown) => unknown)
        | undefined;

      let globals: unknown;
      if (persist) {
        if (!kataGlobals && dictCtor) {
          kataGlobals = dictCtor();
        }
        globals = kataGlobals ?? undefined;
      } else if (dictCtor) {
        globals = dictCtor();
      }

      // Register edu tables via JSON so null/bool stay valid Python.
      await runtime.runPythonAsync(
        `
import json
import edu
edu._reset_outputs()
edu.register_tables(json.loads(${JSON.stringify(JSON.stringify(tableMap))}))
`,
        globals ? { globals } : undefined,
      );

      const lastHandle = await runtime.runPythonAsync(
        msg.code,
        globals ? { globals } : undefined,
      );

      // Capture open matplotlib figures.
      await runtime.runPythonAsync(
        'import edu; edu.capture_figures()',
        globals ? { globals } : undefined,
      );

      // Notebook mode: if the cell ended in an expression (e.g. orders.head())
      // and nothing was edu.display()'d yet, show that value like Jupyter.
      if (
        persist &&
        lastHandle !== undefined &&
        lastHandle !== null &&
        !msg.expectedVariable &&
        !msg.expectedFunction &&
        globals &&
        typeof (globals as { set?: unknown }).set === 'function'
      ) {
        const preview = toJsValue(
          await runtime.runPythonAsync('import edu; len(edu._displays)', {
            globals,
          }),
        );
        if (Number(preview) === 0) {
          (globals as { set: (k: string, v: unknown) => void }).set(
            '_notebook_last',
            lastHandle,
          );
          await runtime.runPythonAsync(
            'import edu\nedu.display(_notebook_last)\ndel _notebook_last\n',
            { globals },
          );
        }
      }

      const outputsHandle = await runtime.runPythonAsync(
        'import edu; edu.pop_outputs()',
        globals ? { globals } : undefined,
      );
      const outputs = toCloneable(outputsHandle) as {
        displays?: unknown[];
        charts?: unknown[];
        images?: string[];
      };

      let answer: unknown = null;
      if (msg.expectedVariable) {
        const getCode = `globals().get(${JSON.stringify(msg.expectedVariable)})`;
        const handle = await runtime.runPythonAsync(
          getCode,
          globals ? { globals } : undefined,
        );
        if (handle === undefined || handle === null) {
          throw new Error(
            `Variable "${msg.expectedVariable}" was not defined after running the code`,
          );
        }
        answer = toCloneable(handle);
      }

      let functionResults: unknown[] | undefined;
      if (msg.expectedFunction && msg.functionInputs) {
        functionResults = [];
        for (const input of msg.functionInputs) {
          const call = await runtime.runPythonAsync(
            `import json\n${msg.expectedFunction}(json.loads(${JSON.stringify(JSON.stringify(input))}))`,
            globals ? { globals } : undefined,
          );
          functionResults.push(toCloneable(call));
        }
      }

      // Prefer last chart as the answer for chart-mode tasks.
      if (
        !msg.expectedVariable &&
        !msg.expectedFunction &&
        outputs.charts &&
        outputs.charts.length > 0
      ) {
        answer = outputs.charts[outputs.charts.length - 1];
      }

      const response: PyodideResponse = {
        id: msg.id,
        type: 'result',
        answer: toCloneable(answer),
        stdout: stdoutChunks.join(''),
        displays: outputs.displays,
        charts: outputs.charts,
        images: outputs.images,
        functionResults,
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
