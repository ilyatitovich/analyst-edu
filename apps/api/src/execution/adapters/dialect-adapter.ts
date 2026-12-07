import type { Dialect, ExecutionLimits, QueryResult } from '@analyst-edu/shared';

export interface DialectAdapter {
  readonly dialect: Exclude<Dialect, 'mysql'>;
  run(
    sql: string,
    dataset: string,
    limits: ExecutionLimits,
  ): Promise<QueryResult>;
}
