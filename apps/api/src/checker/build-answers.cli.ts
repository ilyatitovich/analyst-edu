import { Logger } from '@nestjs/common';
import { spawn } from 'node:child_process';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, '../../../../');

/**
 * Runs each Python solution.py against datasets/out/<dataset> and
 * datasets/out/<dataset>_v2 (when present), writing answers.json.
 *
 * Usage: pnpm content:build-answers
 */
async function main(): Promise<void> {
  const logger = new Logger('content:build-answers');
  const contentRoot = process.env.CONTENT_ROOT ?? join(repoRoot, 'content');
  const outRoot = join(repoRoot, 'datasets/out');
  const python = process.env.PYTHON ?? join(repoRoot, 'datasets/.venv/bin/python');

  const files = await collectPythonTasks(contentRoot);
  logger.log(`Found ${files.length} python tasks`);

  let built = 0;
  let skipped = 0;
  for (const file of files) {
    const raw = parseYaml(await readFile(file, 'utf8')) as {
      id?: string;
      dataset?: string;
      runtime?: string;
      check?: { mode?: string; expected_variable?: string };
      solution?: { python?: string };
      answer?: unknown;
    };
    if (raw.runtime !== 'python' || raw.check?.mode !== 'variable') {
      skipped += 1;
      continue;
    }
    if (!raw.dataset || !raw.solution?.python) {
      skipped += 1;
      continue;
    }

    const dir = dirname(file);
    const solutionPath = join(dir, 'solution.py');
    const expectedVar = raw.check.expected_variable ?? 'result';
    const variants = ['default', 'v2'] as const;
    const answers: Record<string, unknown> = {};

    for (const variant of variants) {
      const datasetDir =
        variant === 'default'
          ? join(outRoot, raw.dataset)
          : join(outRoot, `${raw.dataset}_v2`);
      try {
        await readdir(datasetDir);
      } catch {
        if (variant === 'v2') continue;
        logger.warn(`Missing dataset dir ${datasetDir} for ${raw.id}`);
        break;
      }
      const value = await runSolution(python, solutionPath, datasetDir, expectedVar);
      answers[variant] = value;
    }

    if (answers.default === undefined) {
      skipped += 1;
      continue;
    }
    await writeFile(
      join(dir, 'answers.json'),
      `${JSON.stringify(answers, null, 2)}\n`,
      'utf8',
    );
    built += 1;
    logger.log(`Built answers for ${raw.id}`);
  }

  logger.log(`Done. built=${built} skipped=${skipped}`);
}

async function runSolution(
  python: string,
  solutionPath: string,
  dataDir: string,
  expectedVar: string,
): Promise<unknown> {
  const wrapper = `
import json, sys, os, glob, io
import pandas as pd
os.makedirs("/tmp/edu_data", exist_ok=True)
data_dir = ${JSON.stringify(dataDir)}
# Expose CSVs at /data via symlink-like copies into a local /data path relative cwd
import pathlib
pathlib.Path("data").mkdir(exist_ok=True)
for path in glob.glob(os.path.join(data_dir, "*.csv")):
    name = os.path.basename(path)
    target = os.path.join("data", name)
    if not os.path.exists(target):
        os.symlink(path, target)
# edu helper shim
class _Edu:
    @staticmethod
    def load(name):
        return pd.read_csv(os.path.join("data", f"{name}.csv"))
    @staticmethod
    def chart(obj):
        return obj
    @staticmethod
    def display(obj):
        return obj
sys.modules["edu"] = _Edu()
# Also support /data paths used in solutions
pathlib.Path("/data").mkdir(exist_ok=True)
for path in glob.glob(os.path.join(data_dir, "*.csv")):
    name = os.path.basename(path)
    target = f"/data/{name}"
    if not os.path.exists(target):
        try:
            os.symlink(path, target)
        except FileExistsError:
            pass
ns = {}
with open(${JSON.stringify(solutionPath)}) as f:
    code = f.read()
exec(compile(code, ${JSON.stringify(solutionPath)}, "exec"), ns, ns)
result = ns.get(${JSON.stringify(expectedVar)})
def convert(o):
    if hasattr(o, "tolist"):
        return o.tolist()
    if hasattr(o, "to_dict"):
        try:
            return o.to_dict(orient="records")
        except TypeError:
            return o.to_dict()
    if isinstance(o, dict):
        return {k: convert(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)):
        return [convert(v) for v in o]
    if isinstance(o, (str, int, float, bool)) or o is None:
        return o
    return json.loads(json.dumps(o, default=str))
print(json.dumps(convert(result)))
`;
  return new Promise((resolve, reject) => {
    const child = spawn(python, ['-c', wrapper], {
      cwd: dirname(solutionPath),
      env: process.env,
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(stderr || `python exited ${code}`));
        return;
      }
      try {
        resolve(JSON.parse(stdout.trim().split('\n').at(-1) ?? 'null'));
      } catch (error) {
        reject(error);
      }
    });
  });
}

async function collectPythonTasks(root: string): Promise<string[]> {
  const dirs = [
    'python',
    'python-interview',
    'statistics',
    'ab-testing',
    'viz',
    'viz-interview',
    'roles',
  ];
  const out: string[] = [];
  for (const dir of dirs) {
    out.push(...(await walkYaml(join(root, dir))));
  }
  return out;
}

async function walkYaml(dir: string): Promise<string[]> {
  const out: string[] = [];
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walkYaml(full)));
    else if (entry.isFile() && /\.ya?ml$/i.test(entry.name)) out.push(full);
  }
  return out;
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
