# Analyst Edu

Codewars-style skill trainer with Kaggle-style datasets for data analysts.

## Monorepo

| Package | Stack |
| --- | --- |
| `apps/web` | React, Vite, Tailwind CSS |
| `apps/api` | NestJS |
| `packages/shared` | Shared Zod schemas and TypeScript types |

## Prerequisites

- Node.js 20+
- pnpm 12+
- Docker and Docker Compose

## Getting started

```bash
# One-shot bootstrap (env, compose, datasets, install, migrate, content sync):
pnpm bootstrap
pnpm dev
```

Or step by step:

```bash
cp .env.example .env
docker compose up -d
# After sandboxes are healthy, load synthetic datasets (one-shot):
docker compose run --rm dataset-loader
pnpm install
pnpm --filter @analyst-edu/shared build
pnpm db:deploy          # apply Prisma migrations to app-db
pnpm content:sync       # upsert curriculum YAML into app-db
pnpm dev
```

> After pulling sandbox role changes (`checker_ro`, tightened grants), recreate the sandbox volumes once: `docker compose down -v && docker compose up -d && docker compose run --rm dataset-loader`.

- Web: http://localhost:5173
- API: http://localhost:3001

To include the MySQL sandbox (phase 2+ dialect) and load data into it:

```bash
docker compose --profile full up -d
MYSQL_LOAD=1 docker compose --profile full run --rm dataset-loader
```

### Local infrastructure

| Service | Purpose | Default host port |
| --- | --- | --- |
| `app-db` | App Postgres (Prisma) | 5432 |
| `redis` | BullMQ queue and rate limits | 6379 |
| `pg-sandbox` | Read-only Postgres SQL sandbox | 5433 |
| `clickhouse` | Read-only ClickHouse SQL sandbox | 8123 / 9000 |
| `mysql` | Read-only MySQL SQL sandbox (`full` profile) | 3306 |
| `dataset-loader` | One-shot generator + load into sandboxes | — |

Sandbox hardening lives under `infra/`:

- Postgres: `learner_ro` role with `default_transaction_read_only=on` and `statement_timeout=5s`
- ClickHouse: `readonly` profile (`readonly=1`, `max_execution_time=5`, `max_result_rows=1000`)
- MySQL: `learner_ro` with `SELECT` only and `max_execution_time=5000` ms

Host-published sandbox ports are for local development only. Do not expose them in production.

Synthetic domains live under `datasets/` (ecommerce, saas, mobile_game), each with a hidden `*_v2` variant. See `datasets/README.md`.

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Run web and API in watch mode |
| `pnpm build` | Build all packages |
| `pnpm lint` | Lint all packages |
| `pnpm typecheck` | Typecheck all packages |
| `pnpm test` | Run unit tests |
| `pnpm datasets:generate` | Generate CSV datasets locally |
| `pnpm datasets:test` | Determinism / variant divergence tests |
| `pnpm datasets:load` | Run the compose dataset-loader one-shot |
| `pnpm content:sync` | Validate curriculum YAML and upsert into app-db |
| `pnpm content:generate` | Run platform + interview content generators |
| `pnpm bootstrap` | Local env + compose + migrate + content sync |
| `pnpm content:validate-solutions` | Run every content reference solution through the checker |
| `pnpm db:migrate` | Create/apply Prisma migrations (dev) |
| `pnpm db:deploy` | Apply Prisma migrations (CI/prod) |

Curriculum YAML lives under `content/`. Auth uses email/password plus optional GitHub OAuth; the API sets a JWT in an httpOnly cookie. CI runs `content:validate-solutions` against the Postgres and ClickHouse sandboxes (including hidden `*_v2` variants) so reference solutions cannot regress.
