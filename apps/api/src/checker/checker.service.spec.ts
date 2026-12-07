import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { QueryResult, TaskCheck } from '@analyst-edu/shared';
import { CheckerService } from './checker.service.js';

function result(rows: QueryResult['rows']): QueryResult {
  const columns =
    rows[0]?.map((_, i) => ({ name: `c${i}` })) ?? [{ name: 'c0' }];
  return {
    columns,
    rows,
    durationMs: 1,
    truncated: false,
    rowCount: rows.length,
  };
}

const baseCheck: TaskCheck = {
  mode: 'resultset',
  order_sensitive: false,
  float_epsilon: 0.01,
  match_column_names: true,
  hidden_variants: ['ecommerce_v2'],
};

describe('CheckerService', () => {
  const runSync = vi.fn();
  let service: CheckerService;

  beforeEach(() => {
    runSync.mockReset();
    service = new CheckerService({ runSync } as never);
  });

  it('passes when user matches reference on visible and hidden datasets', async () => {
    runSync.mockImplementation(
      async ({ dataset }: { dataset: string }) => {
        if (dataset === 'ecommerce') {
          return result([['Books', 10]]);
        }
        return result([['Toys', 7]]);
      },
    );

    const outcome = await service.check({
      dialect: 'postgres',
      dataset: 'ecommerce',
      userSql: 'SELECT 1',
      referenceSql: 'SELECT 1',
      check: baseCheck,
    });

    expect(outcome.passed).toBe(true);
    expect(outcome.variants).toEqual([
      { dataset: 'ecommerce_v2', passed: true, message: undefined },
    ]);
    // reference + user on visible, then reference + user on hidden
    expect(runSync).toHaveBeenCalledTimes(4);
  });

  it('fails on the visible dataset without running hidden variants', async () => {
    runSync
      .mockResolvedValueOnce(result([[1]])) // reference visible
      .mockResolvedValueOnce(result([[2]])); // user visible

    const outcome = await service.check({
      dialect: 'postgres',
      dataset: 'ecommerce',
      userSql: 'SELECT 2',
      referenceSql: 'SELECT 1',
      check: baseCheck,
    });

    expect(outcome.passed).toBe(false);
    expect(outcome.variants).toEqual([]);
    expect(runSync).toHaveBeenCalledTimes(2);
  });

  it('fails when a hidden variant diverges', async () => {
    runSync.mockImplementation(
      async ({
        dataset,
        sql,
      }: {
        dataset: string;
        sql: string;
      }) => {
        if (dataset === 'ecommerce') {
          return result([[1]]);
        }
        // Hardcoded user answer matches visible only
        if (sql.includes('hardcoded')) {
          return result([[1]]);
        }
        return result([[99]]);
      },
    );

    const outcome = await service.check({
      dialect: 'postgres',
      dataset: 'ecommerce',
      userSql: 'SELECT 1 AS hardcoded',
      referenceSql: 'SELECT count(*) FROM users',
      check: baseCheck,
    });

    expect(outcome.passed).toBe(false);
    expect(outcome.variants?.[0]?.passed).toBe(false);
    expect(outcome.diff?.message).toBeTruthy();
  });

  it('rejects rubric mode', async () => {
    await expect(
      service.check({
        dialect: 'postgres',
        dataset: 'ecommerce',
        userSql: 'SELECT 1',
        referenceSql: 'SELECT 1',
        check: { ...baseCheck, mode: 'rubric' },
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
