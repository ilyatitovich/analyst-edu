import type { Dialect, ExecutionLimits, QueryResult } from '@analyst-edu/shared';

/** Which sandbox credentials to use for a query. */
export type SandboxRole = 'learner' | 'checker' | 'owner';

export interface DialectAdapter {
  readonly dialect: Dialect;
  run(
    sql: string,
    dataset: string,
    limits: ExecutionLimits,
    role?: SandboxRole,
  ): Promise<QueryResult>;
}
