import {
  Injectable,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ExecutionLimits, QueryResult } from '@analyst-edu/shared';
import { Pool, type FieldDef } from 'pg';
import type { AppConfig } from '../../config/configuration.js';
import { serializeCell } from '../serialize-cell.js';
import type { DialectAdapter } from './dialect-adapter.js';

const IDENTIFIER = /^[a-z_][a-z0-9_]*$/i;

@Injectable()
export class PostgresAdapter implements DialectAdapter, OnModuleDestroy {
  readonly dialect = 'postgres' as const;
  private readonly pool: Pool;

  constructor(config: ConfigService<AppConfig, true>) {
    const pg = config.get('pgSandbox', { infer: true });
    this.pool = new Pool({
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

    const client = await this.pool.connect();
    const started = performance.now();

    try {
      await client.query('BEGIN READ ONLY');
      await client.query(`SET LOCAL search_path TO ${quoteIdent(dataset)}`);
      await client.query(
        `SET LOCAL statement_timeout TO ${Math.max(1, Math.floor(limits.statementTimeoutMs))}`,
      );

      // Fetch one extra row so we can set truncated without a second count query.
      const limitedSql = wrapWithLimit(sql, limits.maxRows + 1);
      const result = await client.query({
        text: limitedSql,
        rowMode: 'array',
      });

      await client.query('COMMIT');

      const truncated = result.rows.length > limits.maxRows;
      const rows = (truncated ? result.rows.slice(0, limits.maxRows) : result.rows).map(
        (row) => (row as unknown[]).map(serializeCell),
      );

      return {
        columns: result.fields.map((field: FieldDef) => ({
          name: field.name,
          type: String(field.dataTypeID),
        })),
        rows,
        durationMs: Math.round(performance.now() - started),
        truncated,
        rowCount: rows.length,
      };
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // Connection may already be broken; discard below.
      }
      throw mapPgError(error);
    } finally {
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
