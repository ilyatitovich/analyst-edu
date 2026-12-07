import type {
  DatasetSlug,
  ExecutionLimits,
  QueryResult,
  RunQueryRequest,
} from '@analyst-edu/shared';

export type ExecutionJobName = 'run';

export interface ExecutionJobData {
  request: RunQueryRequest;
  userKey: string;
  limits: ExecutionLimits;
}

export type ExecutionJobResult = QueryResult;

export interface ExecutionRunOptions {
  userKey: string;
  /** Bypass the queue (used by CheckerModule / internal callers). */
  sync?: boolean;
}

export type { DatasetSlug, ExecutionLimits, RunQueryRequest };
