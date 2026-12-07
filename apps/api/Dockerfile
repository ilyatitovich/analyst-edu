# Multi-stage production image for the NestJS API.
FROM node:22-bookworm-slim AS deps
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@12.16.1 --activate
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml .npmrc ./
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile --filter @analyst-edu/api...

FROM deps AS build
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN pnpm --filter @analyst-edu/shared build \
  && pnpm --filter @analyst-edu/api prisma:generate \
  && pnpm --filter @analyst-edu/api build

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN corepack enable && corepack prepare pnpm@12.16.1 --activate
COPY --from=build /app /app
EXPOSE 3001
CMD ["sh", "-c", "pnpm --filter @analyst-edu/api prisma:deploy && node apps/api/dist/main.js"]
