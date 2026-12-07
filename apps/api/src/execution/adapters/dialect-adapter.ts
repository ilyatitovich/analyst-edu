import type { Dialect, ExecutionLimits, QueryResult } from '@analyst-edu/shared';

export interface DialectAdapter {
  readonly dialect: Dialect;
  run(
    sql: string,
    dataset: string,
    limits: ExecutionLimits,
  ): Promise<QueryResult>;
}
