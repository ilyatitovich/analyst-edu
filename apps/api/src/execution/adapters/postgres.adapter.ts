import {
  Injectable,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ExecutionLimits, QueryResult } from '@analyst-edu/shared';
import { Pool, type FieldDef } from 'pg';
import type { AppConfig } from '../../config/configuration.js';
import { applyResultBudget } from '../result-budget.js';
import type { DialectAdapter, SandboxRole } from './dialect-adapter.js';

const IDENTIFIER = /^[a-z_][a-z0-9_]*$/i;

@Injectable()
export class PostgresAdapter implements DialectAdapter, OnModuleDestroy {
  readonly dialect = 'postgres' as const;
  private readonly learnerPool: Pool;
  private readonly checkerPool: Pool;
  private readonly ownerPool: Pool;

  constructor(config: ConfigService<AppConfig, true>) {
    const pg = config.get('pgSandbox', { infer: true });
    const checker = config.get('pgSandboxChecker', { infer: true });
    const loader = config.get('pgSandboxLoader', { infer: true });
    this.learnerPool = new Pool({
      host: pg.host,
      port: pg.port,
      database: pg.database,
      user: pg.user,
      password: pg.password,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      allowExitOnIdle: true,
      application_name: 'analyst-edu-execution',
    });
    this.checkerPool = new Pool({
      host: checker.host,
      port: checker.port,
      database: checker.database,
      user: checker.user,
      password: checker.password,
      max: 6,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      allowExitOnIdle: true,
      application_name: 'analyst-edu-checker',
    });
    // Private upload owner queries: loader credentials under BEGIN READ ONLY.
    this.ownerPool = new Pool({
      host: loader.host,
      port: loader.port,
      database: loader.database,
      user: loader.user,
      password: loader.password,
      max: 4,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      allowExitOnIdle: true,
      application_name: 'analyst-edu-upload-owner',
    });
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all([
      this.learnerPool.end(),
      this.checkerPool.end(),
      this.ownerPool.end(),
    ]);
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

    const pool =
      role === 'checker'
        ? this.checkerPool
        : role === 'owner'
          ? this.ownerPool
          : this.learnerPool;
    const client = await pool.connect();
    const started = performance.now();

    try {
      await client.query('BEGIN READ ONLY');
      await client.query(`SET LOCAL search_path TO ${quoteIdent(dataset)}`);
      await client.query(
        `SET LOCAL statement_timeout TO ${Math.max(1, Math.floor(limits.statementTimeoutMs))}`,
      );

      // Extended query protocol (values: []) rejects multi-statement payloads.
      // Row cap is enforced in JS after fetch (+1 to detect truncation).
      const limitedSql = wrapWithLimit(sql, limits.maxRows + 1);
      const result = await client.query({
        text: limitedSql,
        values: [],
        rowMode: 'array',
      });

      await client.query('COMMIT');

      const columns = result.fields.map((field: FieldDef) => ({
        name: field.name,
        type: String(field.dataTypeID),
      }));
      const rawRows = (result.rows as unknown[][]).map((row) =>
        Array.isArray(row) ? row : [],
      );

      return applyResultBudget(
        columns,
        rawRows,
        limits,
        Math.round(performance.now() - started),
      );
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // Connection may already be broken; discard below.
      }
      throw mapPgError(error);
    } finally {
      try {
        await client.query('DISCARD ALL');
      } catch {
        // ignore — release still returns the client to the pool
      }
      client.release();
    }
  }
}

function quoteIdent(ident: string): string {
  return `"${ident.replaceAll('"', '""')}"`;
}

/**
 * Wrap an arbitrary single statement so the driver always applies a hard row cap.
 * Outer alias avoids collisions with user-selected column names.
 * Safe only after assertSafeSingleStatement + extended protocol.
 */
function wrapWithLimit(sql: string, maxRows: number): string {
  return `SELECT * FROM (${sql}) AS __analyst_edu_q LIMIT ${maxRows}`;
}

function mapPgError(error: unknown): Error {
  if (!(error instanceof Error)) {
    return new Error('Postgres query failed');
  }
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : undefined;

  if (code === '57014') {
    return new Error('Query exceeded the statement timeout');
  }
  if (code === '25006') {
    return new Error('Write operations are not allowed in the sandbox');
  }
  return error;
}
