import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { afterAll, describe, expect, it } from 'vitest';
import configuration from '../../config/configuration.js';
import { ClickHouseAdapter } from './clickhouse.adapter.js';
import { MySqlAdapter } from './mysql.adapter.js';
import { PostgresAdapter } from './postgres.adapter.js';

const sandboxesUp = process.env.EXEC_INTEGRATION === '1';
const mysqlUp = process.env.MYSQL_VALIDATE === '1';

describe.skipIf(!sandboxesUp)('Dialect adapters (integration)', () => {
  let postgres: PostgresAdapter;
  let clickhouse: ClickHouseAdapter;
  let mysql: MySqlAdapter | undefined;

  afterAll(async () => {
    await postgres?.onModuleDestroy();
    await clickhouse?.onModuleDestroy();
    await mysql?.onModuleDestroy();
  });

  it('runs a SELECT against Postgres ecommerce', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          load: [configuration],
          envFilePath: ['../../.env', '.env'],
        }),
      ],
      providers: [PostgresAdapter],
    }).compile();

    postgres = moduleRef.get(PostgresAdapter);
    const result = await postgres.run(
      'SELECT 1 AS n',
      'ecommerce',
      { maxRows: 100, statementTimeoutMs: 5000 },
    );

    expect(result.columns.map((c) => c.name)).toEqual(['n']);
    expect(result.rows).toEqual([[1]]);
    expect(result.truncated).toBe(false);
  });

  it('runs a SELECT against ClickHouse ecommerce', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          load: [configuration],
          envFilePath: ['../../.env', '.env'],
        }),
      ],
      providers: [ClickHouseAdapter],
    }).compile();

    clickhouse = moduleRef.get(ClickHouseAdapter);
    const result = await clickhouse.run(
      'SELECT 1 AS n',
      'ecommerce',
      { maxRows: 100, statementTimeoutMs: 5000 },
    );

    expect(result.columns.map((c) => c.name)).toEqual(['n']);
    expect(result.rows[0]?.[0]).toBe(1);
    expect(result.truncated).toBe(false);
  });

  it.skipIf(!mysqlUp)('runs a SELECT against MySQL ecommerce', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          load: [configuration],
          envFilePath: ['../../.env', '.env'],
        }),
      ],
      providers: [MySqlAdapter],
    }).compile();

    mysql = moduleRef.get(MySqlAdapter);
    const result = await mysql!.run(
      'SELECT 1 AS n',
      'ecommerce',
      { maxRows: 100, statementTimeoutMs: 5000 },
    );

    expect(result.columns.map((c) => c.name)).toEqual(['n']);
    expect(Number(result.rows[0]?.[0])).toBe(1);
    expect(result.truncated).toBe(false);
  });
});
