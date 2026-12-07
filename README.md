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

## Getting started

```bash
pnpm install
pnpm --filter @analyst-edu/shared build
pnpm dev
```

- Web: http://localhost:5173
- API: http://localhost:3001

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Run web and API in watch mode |
| `pnpm build` | Build all packages |
| `pnpm lint` | Lint all packages |
| `pnpm typecheck` | Typecheck all packages |
| `pnpm test` | Run unit tests |
