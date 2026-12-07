#!/usr/bin/env node
/**
 * Unified content generator entrypoint.
 * Runs platform-content then interview-content generators.
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function run(script) {
  const result = spawnSync(process.execPath, [script], {
    cwd: root,
    stdio: 'inherit',
    env: process.env,
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run(join(root, 'scripts/platform-content/generate.mjs'));
run(join(root, 'scripts/interview-content/generate.mjs'));
console.log('Content generators finished.');
