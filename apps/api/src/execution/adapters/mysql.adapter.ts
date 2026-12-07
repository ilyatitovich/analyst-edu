import {
  Injectable,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ExecutionLimits, QueryResult } from '@analyst-edu/shared';
import mysql, { type Pool, type RowDataPacket } from 'mysql2/promise';
import type { AppConfig } from '../../config/configuration.js';
import { serializeCell } from '../serialize-cell.js';
import type { DialectAdapter } from './dialect-adapter.js';

const IDENTIFIER = /^[a-z_][a-z0-9_]*$/i;

@Injectable()
export class MySqlAdapter implements DialectAdapter, OnModuleDestroy {
  readonly dialect = 'mysql' as const;
  private readonly pool: Pool;

  constructor(config: ConfigService<AppConfig, true>) {
    const cfg = config.get('mysqlSandbox', { infer: true });
    this.pool = mysql.createPool({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      waitForConnections: true,
      connectionLimit: 10,
      maxIdle: 10,
      idleTimeout: 30_000,
      enableKeepAlive: true,
      // Per-session query time limit (ms); complements server max_execution_time.
      connectAttributes: {},
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }

  async run(
    sql: string,
    dataset: string,
    limits: ExecutionLimits,
  ): Promise<QueryResult> {
    if (!IDENTIFIER.test(dataset)) {
      throw new ServiceUnavailableException('Invalid dataset identifier');
    }

    const connection = await this.pool.getConnection();
    const started = performance.now();

    try {
      await connection.query(`USE \`${dataset.replaceAll('`', '')}\``);
      await connection.query(
        `SET SESSION max_execution_time = ${Math.max(1, Math.floor(limits.statementTimeoutMs))}`,
      );

      const limitedSql = wrapWithLimit(sql, limits.maxRows + 1);
      const [rows, fields] = await connection.query<RowDataPacket[]>({
        sql: limitedSql,
        rowsAsArray: true,
      });

      const truncated = rows.length > limits.maxRows;
      const sliced = truncated ? rows.slice(0, limits.maxRows) : rows;
      const serialized = sliced.map((row) =>
        (row as unknown as unknown[]).map(serializeCell),
      );

      const columns = (Array.isArray(fields) ? fields : []).map((field) => ({
        name: field.name,
        type: String(field.type ?? 'unknown'),
      }));

      return {
        columns,
        rows: serialized,
        durationMs: Math.round(performance.now() - started),
        truncated,
        rowCount: serialized.length,
      };
    } catch (error) {
      throw mapMySqlError(error);
    } finally {
      connection.release();
    }
  }
}

function wrapWithLimit(sql: string, maxRows: number): string {
  return `SELECT * FROM (${sql}) AS __analyst_edu_q LIMIT ${maxRows}`;
}

function mapMySqlError(error: unknown): Error {
  if (!(error instanceof Error)) {
    return new Error('MySQL query failed');
  }
  const message = error.message;
  if (/maximum statement execution time exceeded|max_execution_time/i.test(message)) {
    return new Error('Query exceeded the statement timeout');
  }
  if (/INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|denied/i.test(message) &&
    /command denied|read.?only|cannot execute/i.test(message)) {
    return new Error('Write operations are not allowed in the sandbox');
  }
  return error;
}
