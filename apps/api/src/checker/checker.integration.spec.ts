import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { afterAll, describe, expect, it } from 'vitest';
import configuration from '../config/configuration.js';
import { AdapterRegistry } from '../execution/adapters/adapter.registry.js';
import { ClickHouseAdapter } from '../execution/adapters/clickhouse.adapter.js';
import type { DialectAdapter } from '../execution/adapters/dialect-adapter.js';
import { PostgresAdapter } from '../execution/adapters/postgres.adapter.js';
import { DIALECT_ADAPTERS } from '../execution/constants.js';
import { ExecutionService } from '../execution/execution.service.js';
import { CheckerService } from './checker.service.js';

const sandboxesUp = process.env.EXEC_INTEGRATION === '1';

describe.skipIf(!sandboxesUp)('CheckerService (integration)', () => {
  let checker: CheckerService;
  let postgres: PostgresAdapter;
  let clickhouse: ClickHouseAdapter;

  afterAll(async () => {
    await postgres?.onModuleDestroy();
    await clickhouse?.onModuleDestroy();
  });

  it('accepts matching reference SQL on ecommerce + ecommerce_v2', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          load: [configuration],
          envFilePath: ['../../.env', '.env'],
        }),
      ],
      providers: [
        PostgresAdapter,
        ClickHouseAdapter,
        {
          provide: DIALECT_ADAPTERS,
          useFactory: (
            pg: PostgresAdapter,
            ch: ClickHouseAdapter,
          ): DialectAdapter[] => [pg, ch],
          inject: [PostgresAdapter, ClickHouseAdapter],
        },
        AdapterRegistry,
        {
          provide: ExecutionService,
          useFactory: (adapters: AdapterRegistry) => {
            // Minimal stub: checker only needs runSync.
            return {
              runSync: (request: {
                dialect: 'postgres' | 'clickhouse';
                dataset: string;
                sql: string;
              }) =>
                adapters
                  .get(request.dialect)
                  .run(request.sql, request.dataset, {
                    maxRows: 1000,
                    statementTimeoutMs: 5000,
                  }),
            };
          },
          inject: [AdapterRegistry],
        },
        CheckerService,
      ],
    }).compile();

    postgres = moduleRef.get(PostgresAdapter);
    clickhouse = moduleRef.get(ClickHouseAdapter);
    checker = moduleRef.get(CheckerService);

    const result = await checker.check({
      dialect: 'postgres',
      dataset: 'ecommerce',
      userSql: 'SELECT count(*)::bigint AS n FROM users',
      referenceSql: 'SELECT count(*)::bigint AS n FROM users',
      check: {
        mode: 'scalar',
        order_sensitive: false,
        float_epsilon: 0.01,
        match_column_names: true,
        hidden_variants: ['ecommerce_v2'],
      },
    });

    expect(result.passed).toBe(true);
    expect(result.variants?.every((v) => v.passed)).toBe(true);
  });
});
