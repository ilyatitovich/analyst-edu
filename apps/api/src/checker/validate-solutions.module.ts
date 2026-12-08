import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import configuration from '../config/configuration.js';
import type { AppConfig } from '../config/configuration.js';
import { AdapterRegistry } from '../execution/adapters/adapter.registry.js';
import { ClickHouseAdapter } from '../execution/adapters/clickhouse.adapter.js';
import type { DialectAdapter } from '../execution/adapters/dialect-adapter.js';
import { PostgresAdapter } from '../execution/adapters/postgres.adapter.js';
import { DIALECT_ADAPTERS } from '../execution/constants.js';
import { ExecutionService } from '../execution/execution.service.js';
import {
  assertSafeAssertQuery,
  assertSafeWritableScript,
} from '../execution/sql-guard.js';
import { writeSchemaName } from '../execution/write-schema.js';
import { CheckerService } from './checker.service.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const repoRootEnv = join(here, '../../../../.env');

/**
 * Minimal Nest context for the reference-solution CLI: adapters + checker only.
 * Avoids Redis / BullMQ so CI only needs the SQL sandboxes.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath: [
        join(process.cwd(), '.env'),
        join(process.cwd(), '../../.env'),
        repoRootEnv,
      ],
    }),
  ],
  providers: [
    PostgresAdapter,
    ClickHouseAdapter,
    {
      provide: DIALECT_ADAPTERS,
      useFactory: (
        postgres: PostgresAdapter,
        clickhouse: ClickHouseAdapter,
      ): DialectAdapter[] => [postgres, clickhouse],
      inject: [PostgresAdapter, ClickHouseAdapter],
    },
    AdapterRegistry,
    {
      provide: ExecutionService,
      inject: [AdapterRegistry, PostgresAdapter, ConfigService],
      useFactory: (
        adapters: AdapterRegistry,
        postgres: PostgresAdapter,
        config: ConfigService<AppConfig, true>,
      ) => {
        const limits = {
          maxRows: config.get('execution.maxRows', { infer: true }),
          statementTimeoutMs: config.get('execution.statementTimeoutMs', {
            infer: true,
          }),
          maxResultBytes: config.get('execution.maxResultBytes', {
            infer: true,
          }),
        };
        return {
          runSync: (request: {
            dialect: 'postgres' | 'clickhouse';
            dataset: string;
            sql: string;
          }) =>
            adapters
              .get(request.dialect)
              .run(request.sql, request.dataset, limits),
          runWritableScript: (input: {
            ownerKey: string;
            taskSlug: string;
            script: string;
            seedSql?: string | null;
            assertSql?: string | null;
            role: 'learner' | 'checker';
          }) => {
            const statements = assertSafeWritableScript(input.script);
            const assertSql = input.assertSql
              ? assertSafeAssertQuery(input.assertSql)
              : undefined;
            const schema = writeSchemaName(input.ownerKey, input.taskSlug);
            return postgres.runWritable({
              schema,
              seedSql: input.seedSql ?? undefined,
              statements,
              assertSql,
              limits,
              role: input.role,
            });
          },
        } as Pick<ExecutionService, 'runSync' | 'runWritableScript'>;
      },
    },
    CheckerService,
  ],
})
export class ValidateSolutionsModule {}
