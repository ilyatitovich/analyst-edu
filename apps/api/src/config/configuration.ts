const num = (value: string | undefined, fallback: number): number => {
  if (value === undefined || value === '') {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const bool = (value: string | undefined, fallback: boolean): boolean => {
  if (value === undefined || value === '') {
    return fallback;
  }
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
};

const buildDatabaseUrl = (): string => {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }
  const user = process.env.APP_DB_USER ?? 'analyst';
  const password = process.env.APP_DB_PASSWORD ?? 'analyst';
  const host = process.env.APP_DB_HOST ?? 'localhost';
  const port = process.env.APP_DB_PORT ?? '5432';
  const name = process.env.APP_DB_NAME ?? 'analyst_edu';
  return `postgresql://${user}:${password}@${host}:${port}/${name}`;
};

const configuration = () => ({
  webOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
  database: {
    url: buildDatabaseUrl(),
  },
  auth: {
    jwtSecret:
      process.env.JWT_SECRET ?? 'dev-only-change-me-analyst-edu-jwt-secret',
    cookieSecure: bool(process.env.AUTH_COOKIE_SECURE, false),
    cookieMaxAgeMs: num(process.env.AUTH_COOKIE_MAX_AGE_MS, 7 * 24 * 60 * 60 * 1000),
    github: {
      clientId: process.env.GITHUB_CLIENT_ID ?? '',
      clientSecret: process.env.GITHUB_CLIENT_SECRET ?? '',
      callbackUrl:
        process.env.GITHUB_CALLBACK_URL ??
        'http://localhost:3001/auth/github/callback',
    },
  },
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
  /** Ephemeral DDL/DML practice schemas (w_*). */
  pgSandboxRw: {
    host: process.env.PG_SANDBOX_HOST ?? 'localhost',
    port: num(process.env.PG_SANDBOX_PORT, 5433),
    database: process.env.PG_SANDBOX_DB ?? 'sandbox',
    user: process.env.PG_SANDBOX_LEARNER_RW_USER ?? 'learner_rw',
    password: process.env.PG_SANDBOX_LEARNER_RW_PASSWORD ?? 'learner_rw',
  },
  /** Separate role so reference SQL is not visible via pg_stat_activity. */
  pgSandboxChecker: {
    host: process.env.PG_SANDBOX_HOST ?? 'localhost',
    port: num(process.env.PG_SANDBOX_PORT, 5433),
    database: process.env.PG_SANDBOX_DB ?? 'sandbox',
    user: process.env.PG_SANDBOX_CHECKER_USER ?? 'checker_ro',
    password: process.env.PG_SANDBOX_CHECKER_PASSWORD ?? 'checker',
  },
  clickhouse: {
    url:
      process.env.CLICKHOUSE_URL ??
      `http://${process.env.CLICKHOUSE_HOST ?? 'localhost'}:${process.env.CLICKHOUSE_HTTP_PORT ?? 8123}`,
    username: process.env.CLICKHOUSE_LEARNER_USER ?? 'learner_ro',
    password: process.env.CLICKHOUSE_LEARNER_PASSWORD ?? 'learner',
  },
  clickhouseChecker: {
    url:
      process.env.CLICKHOUSE_URL ??
      `http://${process.env.CLICKHOUSE_HOST ?? 'localhost'}:${process.env.CLICKHOUSE_HTTP_PORT ?? 8123}`,
    username: process.env.CLICKHOUSE_CHECKER_USER ?? 'checker_ro',
    password: process.env.CLICKHOUSE_CHECKER_PASSWORD ?? 'checker',
  },
  mysqlSandbox: {
    host: process.env.MYSQL_SANDBOX_HOST ?? 'localhost',
    port: num(process.env.MYSQL_SANDBOX_PORT, 3306),
    user: process.env.MYSQL_SANDBOX_LEARNER_USER ?? 'learner_ro',
    password:
      process.env.MYSQL_SANDBOX_LEARNER_PASSWORD ??
      process.env.MYSQL_LEARNER_PASSWORD ??
      'learner',
  },
  mysqlSandboxChecker: {
    host: process.env.MYSQL_SANDBOX_HOST ?? 'localhost',
    port: num(process.env.MYSQL_SANDBOX_PORT, 3306),
    user: process.env.MYSQL_SANDBOX_CHECKER_USER ?? 'checker_ro',
    password: process.env.MYSQL_SANDBOX_CHECKER_PASSWORD ?? 'checker',
  },
  /** Privileged pg-sandbox connection used for user CSV uploads into `u_*` schemas. */
  pgSandboxLoader: {
    host: process.env.PG_SANDBOX_HOST ?? 'localhost',
    port: num(process.env.PG_SANDBOX_PORT, 5433),
    database: process.env.PG_SANDBOX_DB ?? 'sandbox',
    user: process.env.PG_SANDBOX_LOADER_USER ?? 'loader',
    password: process.env.PG_SANDBOX_LOADER_PASSWORD ?? 'loader',
  },
  uploads: {
    maxBytes: num(process.env.UPLOAD_MAX_BYTES, 2 * 1024 * 1024),
    maxRows: num(process.env.UPLOAD_MAX_ROWS, 50_000),
    maxDatasetsPerUser: num(process.env.UPLOAD_MAX_DATASETS, 10),
  },
  llm: {
    enabled: bool(process.env.LLM_FEEDBACK_ENABLED, false),
    baseUrl: process.env.LLM_BASE_URL ?? 'https://api.openai.com/v1',
    apiKey: process.env.LLM_API_KEY ?? '',
    model: process.env.LLM_MODEL ?? 'gpt-4o-mini',
  },
  execution: {
    maxRows: num(process.env.EXEC_MAX_ROWS, 1000),
    statementTimeoutMs: num(process.env.EXEC_STATEMENT_TIMEOUT_MS, 5000),
    maxResultBytes: num(process.env.EXEC_MAX_RESULT_BYTES, 1_048_576),
    rateLimitPerMinute: num(process.env.EXEC_RATE_LIMIT_PER_MIN, 30),
    userConcurrency: num(process.env.EXEC_USER_CONCURRENCY, 2),
    jobTimeoutMs: num(process.env.EXEC_JOB_TIMEOUT_MS, 15_000),
    workerConcurrency: num(process.env.EXEC_WORKER_CONCURRENCY, 4),
  },
});

export type AppConfig = ReturnType<typeof configuration>;
export default configuration;
