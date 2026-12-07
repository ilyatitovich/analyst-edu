import {
  Injectable,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ExecutionLimits, QueryResult } from '@analyst-edu/shared';
import mysql, { type Pool, type RowDataPacket } from 'mysql2/promise';
import type { AppConfig } from '../../config/configuration.js';
import { applyResultBudget } from '../result-budget.js';
import type { DialectAdapter, SandboxRole } from './dialect-adapter.js';

const IDENTIFIER = /^[a-z_][a-z0-9_]*$/i;

@Injectable()
export class MySqlAdapter implements DialectAdapter, OnModuleDestroy {
  readonly dialect = 'mysql' as const;
  private readonly learnerPool: Pool;
  private readonly checkerPool: Pool;

  constructor(config: ConfigService<AppConfig, true>) {
    const cfg = config.get('mysqlSandbox', { infer: true });
    const checker = config.get('mysqlSandboxChecker', { infer: true });
    this.learnerPool = mysql.createPool({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      waitForConnections: true,
      connectionLimit: 10,
      maxIdle: 10,
      idleTimeout: 30_000,
      enableKeepAlive: true,
      multipleStatements: false,
    });
    this.checkerPool = mysql.createPool({
      host: checker.host,
      port: checker.port,
      user: checker.user,
      password: checker.password,
      waitForConnections: true,
      connectionLimit: 6,
      maxIdle: 6,
      idleTimeout: 30_000,
      enableKeepAlive: true,
      multipleStatements: false,
    });
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all([this.learnerPool.end(), this.checkerPool.end()]);
  }

  async run(
    sql: string,
    dataset: string,
    limits: ExecutionLimits,
    role: SandboxRole = 'learner',
  ): Promise<QueryResult> {
    if (!IDENTIFIER.test(dataset)) {
      throw new ServiceUnavailableException('Invalid dataset identifier');
    }

    // Uploads are Postgres-only; owner falls back to learner credentials.
    const pool =
      role === 'checker'
        ? this.checkerPool
        : this.learnerPool;
    const connection = await pool.getConnection();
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
        values: [],
      });

      const columns = (Array.isArray(fields) ? fields : []).map((field) => ({
        name: field.name,
        type: String(field.type ?? 'unknown'),
      }));
      const rawRows = (rows as unknown as unknown[][]).map((row) =>
        Array.isArray(row) ? row : [],
      );

      return applyResultBudget(
        columns,
        rawRows,
        limits,
        Math.round(performance.now() - started),
      );
    } catch (error) {
      throw mapMySqlError(error);
    } finally {
      try {
        await connection.query('RESET CONNECTION');
      } catch {
        // ignore
      }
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
  if (
    /INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|denied/i.test(message) &&
    /command denied|read.?only|cannot execute/i.test(message)
  ) {
    return new Error('Write operations are not allowed in the sandbox');
  }
  return error;
}
