export const EXECUTION_QUEUE = 'sql-execution';

export const REDIS_CLIENT = Symbol('REDIS_CLIENT');

export const DIALECT_ADAPTERS = Symbol('DIALECT_ADAPTERS');

const parsedWorkerConcurrency = Number(process.env.EXEC_WORKER_CONCURRENCY ?? 4);

export const EXECUTION_WORKER_CONCURRENCY =
  Number.isFinite(parsedWorkerConcurrency) && parsedWorkerConcurrency > 0
    ? Math.floor(parsedWorkerConcurrency)
    : 4;
