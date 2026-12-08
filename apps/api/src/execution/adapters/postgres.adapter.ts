import {
  Injectable,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ExecutionLimits, QueryResult } from '@analyst-edu/shared';
import { Pool, type FieldDef, type QueryResult as PgQueryResult } from 'pg';
import type { AppConfig } from '../../config/configuration.js';
import { applyResultBudget } from '../result-budget.js';
import { quoteIdent } from '../write-schema.js';
import type { DialectAdapter, SandboxRole } from './dialect-adapter.js';

const IDENTIFIER = /^[a-z_][a-z0-9_]*$/i;

export interface WritableRunInput {
  schema: string;
  seedSql?: string;
  statements: string[];
  /** Optional final SELECT used when the script has no trailing SELECT. */
  assertSql?: string;
  limits: ExecutionLimits;
  role: 'learner' | 'checker';
}

@Injectable()
export class PostgresAdapter implements DialectAdapter, OnModuleDestroy {
  readonly dialect = 'postgres' as const;
  private readonly learnerPool: Pool;
  private readonly learnerRwPool: Pool;
  private readonly checkerPool: Pool;
  private readonly ownerPool: Pool;

  constructor(config: ConfigService<AppConfig, true>) {
    const pg = config.get('pgSandbox', { infer: true });
    const rw = config.get('pgSandboxRw', { infer: true });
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
    this.learnerRwPool = new Pool({
      host: rw.host,
      port: rw.port,
      database: rw.database,
      user: rw.user,
      password: rw.password,
      max: 6,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      allowExitOnIdle: true,
      application_name: 'analyst-edu-execution-rw',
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
    // Private upload owner queries + writable schema bootstrap.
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
      this.learnerRwPool.end(),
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

  /**
   * Reset an ephemeral w_* schema, apply seed, run a multi-statement script,
   * then return the last SELECT result (script trailing SELECT, else assertSql).
   */
  async runWritable(input: WritableRunInput): Promise<QueryResult> {
    if (!IDENTIFIER.test(input.schema)) {
      throw new ServiceUnavailableException('Invalid write schema identifier');
    }

    await this.resetWriteSchema(input.schema);

    const pool =
      input.role === 'checker' ? this.checkerPool : this.learnerRwPool;
    const client = await pool.connect();
    const started = performance.now();

    try {
      await client.query('BEGIN');
      await client.query(
        `SET LOCAL search_path TO ${quoteIdent(input.schema)}`,
      );
      await client.query(
        `SET LOCAL statement_timeout TO ${Math.max(1, Math.floor(input.limits.statementTimeoutMs))}`,
      );

      if (input.seedSql?.trim()) {
        await client.query(input.seedSql);
      }

      let lastSelect: PgQueryResult<unknown[]> | null = null;
      for (const statement of input.statements) {
        const result = (await client.query({
          text: statement,
          values: [],
          rowMode: 'array',
        })) as PgQueryResult<unknown[]>;
        if (/^(with|select)\b/i.test(statement.replace(/^\(+/, '').trimStart())) {
          lastSelect = result;
        }
      }

      if (!lastSelect && input.assertSql?.trim()) {
        lastSelect = (await client.query({
          text: wrapWithLimit(input.assertSql.trim(), input.limits.maxRows + 1),
          values: [],
          rowMode: 'array',
        })) as PgQueryResult<unknown[]>;
      }

      await client.query('COMMIT');

      if (!lastSelect) {
        return {
          columns: [],
          rows: [],
          truncated: false,
          rowCount: 0,
          durationMs: Math.round(performance.now() - started),
        };
      }

      const columns = lastSelect.fields.map((field: FieldDef) => ({
        name: field.name,
        type: String(field.dataTypeID),
      }));
      const rawRows = (lastSelect.rows as unknown[][]).map((row) =>
        Array.isArray(row) ? row : [],
      );

      return applyResultBudget(
        columns,
        rawRows,
        input.limits,
        Math.round(performance.now() - started),
      );
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // ignore
      }
      throw mapPgError(error);
    } finally {
      try {
        await client.query('DISCARD ALL');
      } catch {
        // ignore
      }
      client.release();
    }
  }

  /** Drop/recreate schema and grant to learner_rw + checker_ro. */
  async resetWriteSchema(schema: string): Promise<void> {
    if (!IDENTIFIER.test(schema)) {
      throw new ServiceUnavailableException('Invalid write schema identifier');
    }
    const client = await this.ownerPool.connect();
    try {
      const q = quoteIdent(schema);
      await client.query(`DROP SCHEMA IF EXISTS ${q} CASCADE`);
      await client.query(`CREATE SCHEMA ${q}`);
      // Grading runs assert SELECTs as learner_rw in the same session as the
      // script, so checker_ro grants are unnecessary for writable practice.
      await client.query(`GRANT USAGE, CREATE ON SCHEMA ${q} TO learner_rw`);
      await client.query(
        `GRANT USAGE ON SCHEMA ${q} TO checker_ro`,
      );
    } finally {
      client.release();
    }
  }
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
  if (code === '23505') {
    return new Error(`Unique constraint violation: ${error.message}`);
  }
  if (code === '23503') {
    return new Error(`Foreign key violation: ${error.message}`);
  }
  if (code === '23514') {
    return new Error(`Check constraint violation: ${error.message}`);
  }
  if (code === '23502') {
    return new Error(`Not-null violation: ${error.message}`);
  }
  return error;
}
