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
      inject: [AdapterRegistry, ConfigService],
      useFactory: (
        adapters: AdapterRegistry,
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
        };
      },
    },
    CheckerService,
  ],
})
export class ValidateSolutionsModule {}
