import { config as loadEnv } from 'dotenv';
import { resolve } from 'node:path';
import { defineConfig, env } from 'prisma/config';

loadEnv({ path: resolve(process.cwd(), '../../.env') });
loadEnv({ path: resolve(process.cwd(), '.env') });

const databaseUrl =
  process.env.DATABASE_URL ??
  (() => {
    const user = process.env.APP_DB_USER ?? 'analyst';
    const password = process.env.APP_DB_PASSWORD ?? 'analyst';
    const host = process.env.APP_DB_HOST ?? 'localhost';
    const port = process.env.APP_DB_PORT ?? '5432';
    const name = process.env.APP_DB_NAME ?? 'analyst_edu';
    return `postgresql://${user}:${password}@${host}:${port}/${name}`;
  })();

process.env.DATABASE_URL ??= databaseUrl;

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
