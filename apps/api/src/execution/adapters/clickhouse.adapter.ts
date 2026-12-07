import {
  Injectable,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, type ClickHouseClient } from '@clickhouse/client';
import type { ExecutionLimits, QueryResult } from '@analyst-edu/shared';
import type { AppConfig } from '../../config/configuration.js';
import { serializeCell } from '../serialize-cell.js';
import type { DialectAdapter } from './dialect-adapter.js';

const IDENTIFIER = /^[a-z_][a-z0-9_]*$/i;

@Injectable()
export class ClickHouseAdapter implements DialectAdapter, OnModuleDestroy {
  readonly dialect = 'clickhouse' as const;
  private readonly clients = new Map<string, ClickHouseClient>();
  private readonly url: string;
  private readonly username: string;
  private readonly password: string;

  constructor(config: ConfigService<AppConfig, true>) {
    const ch = config.get('clickhouse', { infer: true });
    this.url = ch.url;
    this.username = ch.username;
    this.password = ch.password;
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all(
      [...this.clients.values()].map(async (client) => {
        await client.close();
      }),
    );
    this.clients.clear();
  }

  async run(
    sql: string,
    dataset: string,
    limits: ExecutionLimits,
  ): Promise<QueryResult> {
    if (!IDENTIFIER.test(dataset)) {
      throw new ServiceUnavailableException('Invalid dataset identifier');
    }

    const client = this.clientFor(dataset);
    const started = performance.now();
    const maxRows = Math.max(1, Math.floor(limits.maxRows));
    // limits.statementTimeoutMs is enforced by the ClickHouse readonly profile
    // (max_execution_time); the profile forbids per-query overrides.

    try {
      // Profile max_result_rows is 1000 and readonly; SQL LIMIT is the API cap.
      // Treat hitting the cap as truncated (may false-positive on exact-size results).
      const resultSet = await client.query({
        query: wrapWithLimit(sql, maxRows),
        format: 'JSON',
      });

      const payload = await resultSet.json<Record<string, unknown>>();
      const columns = (payload.meta ?? []).map((col) => ({
        name: col.name,
        type: col.type,
      }));
      const data = payload.data ?? [];
      const truncated = data.length >= maxRows;
      const rows = data.map((row) =>
        columns.map((col) => serializeCell(row[col.name])),
      );

      return {
        columns,
        rows,
        durationMs: Math.round(performance.now() - started),
        truncated,
        rowCount: rows.length,
      };
    } catch (error) {
      throw mapClickHouseError(error);
    }
  }

  private clientFor(dataset: string): ClickHouseClient {
    const existing = this.clients.get(dataset);
    if (existing) {
      return existing;
    }
    const client = createClient({
      url: this.url,
      username: this.username,
      password: this.password,
      database: dataset,
    });
    this.clients.set(dataset, client);
    return client;
  }
}

function wrapWithLimit(sql: string, maxRows: number): string {
  return `SELECT * FROM (${sql}) AS __analyst_edu_q LIMIT ${maxRows}`;
}

function mapClickHouseError(error: unknown): Error {
  if (!(error instanceof Error)) {
    return new Error('ClickHouse query failed');
  }
  const message = error.message;
  if (/TIMEOUT_EXCEEDED|max_execution_time/i.test(message)) {
    return new Error('Query exceeded the statement timeout');
  }
  if (/Cannot execute query in readonly mode|Cannot modify .* setting in readonly mode/i.test(
    message,
  )) {
    return new Error('Write operations are not allowed in the sandbox');
  }
  return error;
}
