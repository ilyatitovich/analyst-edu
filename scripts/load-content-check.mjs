import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { register } from 'node:module';

// Use the API package's tsx loader via spawning is easier; inline with dynamic import of dist after build.
const { spawnSync } = await import('node:child_process');
const result = spawnSync(
  'pnpm',
  [
    'exec',
    'tsx',
    'src/content/load-content-check-runner.ts',
  ],
  {
    cwd: new URL('../apps/api', import.meta.url).pathname,
    encoding: 'utf8',
    env: process.env,
  },
);
console.log(result.stdout);
console.error(result.stderr);
process.exit(result.status ?? 1);
