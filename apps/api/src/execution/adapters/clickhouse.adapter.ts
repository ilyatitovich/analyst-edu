import {
  Injectable,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, type ClickHouseClient } from '@clickhouse/client';
import type { ExecutionLimits, QueryResult } from '@analyst-edu/shared';
import type { AppConfig } from '../../config/configuration.js';
import { applyResultBudget } from '../result-budget.js';
import type { DialectAdapter, SandboxRole } from './dialect-adapter.js';

const IDENTIFIER = /^[a-z_][a-z0-9_]*$/i;

@Injectable()
export class ClickHouseAdapter implements DialectAdapter, OnModuleDestroy {
  readonly dialect = 'clickhouse' as const;
  private readonly learnerUrl: string;
  private readonly learnerUser: string;
  private readonly learnerPassword: string;
  private readonly checkerUrl: string;
  private readonly checkerUser: string;
  private readonly checkerPassword: string;
  private readonly clients = new Map<string, ClickHouseClient>();

  constructor(config: ConfigService<AppConfig, true>) {
    const ch = config.get('clickhouse', { infer: true });
    const checker = config.get('clickhouseChecker', { infer: true });
    this.learnerUrl = ch.url;
    this.learnerUser = ch.username;
    this.learnerPassword = ch.password;
    this.checkerUrl = checker.url;
    this.checkerUser = checker.username;
    this.checkerPassword = checker.password;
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
    role: SandboxRole = 'learner',
  ): Promise<QueryResult> {
    if (!IDENTIFIER.test(dataset)) {
      throw new ServiceUnavailableException('Invalid dataset identifier');
    }

    // Uploads are Postgres-only; owner uses learner credentials.
    const client = this.clientFor(role === 'owner' ? 'learner' : role, dataset);
    const started = performance.now();
    const maxRows = Math.max(1, Math.floor(limits.maxRows));

    try {
      const resultSet = await client.query({
        query: wrapWithLimit(sql, maxRows + 1),
        format: 'JSON',
      });

      const payload = await resultSet.json<Record<string, unknown>>();
      const columns = (payload.meta ?? []).map((col) => ({
        name: col.name,
        type: col.type,
      }));
      const data = payload.data ?? [];
      const rawRows = data.map((row) => columns.map((col) => row[col.name]));

      return applyResultBudget(
        columns,
        rawRows,
        limits,
        Math.round(performance.now() - started),
      );
    } catch (error) {
      throw mapClickHouseError(error);
    }
  }

  private clientFor(role: SandboxRole, dataset: string): ClickHouseClient {
    const key = `${role}:${dataset}`;
    const existing = this.clients.get(key);
    if (existing) {
      return existing;
    }
    // Bound the map: learners only use a handful of domain DBs.
    if (this.clients.size > 64) {
      const oldest = this.clients.keys().next().value;
      if (oldest) {
        const stale = this.clients.get(oldest);
        this.clients.delete(oldest);
        void stale?.close();
      }
    }
    const client = createClient({
      url: role === 'checker' ? this.checkerUrl : this.learnerUrl,
      username: role === 'checker' ? this.checkerUser : this.learnerUser,
      password: role === 'checker' ? this.checkerPassword : this.learnerPassword,
      database: dataset,
    });
    this.clients.set(key, client);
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
  if (
    /Cannot execute query in readonly mode|Cannot modify .* setting in readonly mode/i.test(
      message,
    )
  ) {
    return new Error('Write operations are not allowed in the sandbox');
  }
  return error;
}
