import type {
  DatasetSlug,
  ExecutionLimits,
  QueryResult,
  RunQueryRequest,
} from '@analyst-edu/shared';
import type { AuthUser } from '../auth/auth.types.js';
import type { SandboxRole } from './adapters/dialect-adapter.js';

export type ExecutionJobName = 'run';

export interface ExecutionJobData {
  request: RunQueryRequest;
  userKey: string;
  limits: ExecutionLimits;
  role: SandboxRole;
}

export type ExecutionJobResult = QueryResult;

export interface ExecutionRunOptions {
  userKey: string;
  user?: AuthUser | null;
  /** Bypass the queue (used by CheckerModule / internal callers). */
  sync?: boolean;
  /** Override sandbox role (checker uses 'checker'). */
  role?: SandboxRole;
}

export type { DatasetSlug, ExecutionLimits, RunQueryRequest };
