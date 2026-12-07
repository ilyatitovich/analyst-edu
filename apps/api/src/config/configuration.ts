const num = (value: string | undefined, fallback: number): number => {
  if (value === undefined || value === '') {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const configuration = () => ({
  redis: {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: num(process.env.REDIS_PORT, 6379),
  },
  pgSandbox: {
    host: process.env.PG_SANDBOX_HOST ?? 'localhost',
    port: num(process.env.PG_SANDBOX_PORT, 5433),
    database: process.env.PG_SANDBOX_DB ?? 'sandbox',
    user: process.env.PG_SANDBOX_LEARNER_USER ?? 'learner_ro',
    password: process.env.PG_SANDBOX_LEARNER_PASSWORD ?? 'learner',
  },
  clickhouse: {
    url:
      process.env.CLICKHOUSE_URL ??
      `http://${process.env.CLICKHOUSE_HOST ?? 'localhost'}:${process.env.CLICKHOUSE_HTTP_PORT ?? 8123}`,
    username: process.env.CLICKHOUSE_LEARNER_USER ?? 'learner_ro',
    password: process.env.CLICKHOUSE_LEARNER_PASSWORD ?? 'learner',
  },
  execution: {
    maxRows: num(process.env.EXEC_MAX_ROWS, 1000),
    statementTimeoutMs: num(process.env.EXEC_STATEMENT_TIMEOUT_MS, 5000),
    rateLimitPerMinute: num(process.env.EXEC_RATE_LIMIT_PER_MIN, 30),
    userConcurrency: num(process.env.EXEC_USER_CONCURRENCY, 2),
    jobTimeoutMs: num(process.env.EXEC_JOB_TIMEOUT_MS, 15_000),
    workerConcurrency: num(process.env.EXEC_WORKER_CONCURRENCY, 4),
  },
});

export type AppConfig = ReturnType<typeof configuration>;
export default configuration;
