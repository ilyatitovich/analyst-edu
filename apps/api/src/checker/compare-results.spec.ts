import { describe, expect, it } from 'vitest';
import type { QueryResult } from '@analyst-edu/shared';
import {
  cellsEqual,
  compareResults,
  compareWithTaskCheck,
} from './compare-results.js';

function result(
  columns: string[],
  rows: QueryResult['rows'],
  truncated = false,
): QueryResult {
  return {
    columns: columns.map((name) => ({ name })),
    rows,
    durationMs: 1,
    truncated,
    rowCount: rows.length,
  };
}

describe('cellsEqual', () => {
  it('compares floats within epsilon', () => {
    expect(cellsEqual(1.001, 1.0, 0.01)).toBe(true);
    expect(cellsEqual(1.02, 1.0, 0.01)).toBe(false);
  });

  it('treats boolean and 0/1 as equal', () => {
    expect(cellsEqual(true, 1, 0.01)).toBe(true);
    expect(cellsEqual(false, 0, 0.01)).toBe(true);
  });
});

describe('compareResults', () => {
  it('passes when results match ignoring order (column names required by default)', () => {
    const expected = result(['category', 'revenue'], [
      ['Books', 10.0],
      ['Toys', 5.5],
    ]);
    const actual = result(['category', 'revenue'], [
      ['Toys', 5.5001],
      ['Books', 10],
    ]);

    const outcome = compareResults(expected, actual, {
      orderSensitive: false,
      floatEpsilon: 0.01,
    });

    expect(outcome.passed).toBe(true);
  });

  it('fails when column aliases differ', () => {
    const expected = result(['n'], [[42]]);
    const actual = result(['count'], [[42]]);
    const outcome = compareResults(expected, actual);

    expect(outcome.passed).toBe(false);
    expect(outcome.diff.message).toBe('Column name mismatch');
    expect(outcome.diff.wrongColumns[0]).toMatch(/expected "n"/);
  });

  it('can ignore column aliases when matchColumnNames is false', () => {
    const expected = result(['n'], [[42]]);
    const actual = result(['count'], [[42]]);
    const outcome = compareResults(expected, actual, {
      matchColumnNames: false,
    });

    expect(outcome.passed).toBe(true);
  });

  it('fails on column count mismatch', () => {
    const expected = result(['a', 'b'], [[1, 2]]);
    const actual = result(['a'], [[1]]);
    const outcome = compareResults(expected, actual);

    expect(outcome.passed).toBe(false);
    expect(outcome.diff.wrongColumns[0]).toMatch(/expected 2 column/);
  });

  it('reports missing and extra rows', () => {
    const expected = result(['n'], [[1], [2], [3]]);
    const actual = result(['n'], [[1], [4]]);
    const outcome = compareResults(expected, actual);

    expect(outcome.passed).toBe(false);
    expect(outcome.diff.missingRows).toEqual([[2], [3]]);
    expect(outcome.diff.extraRows).toEqual([[4]]);
  });

  it('respects order_sensitive', () => {
    const expected = result(['n'], [[1], [2]]);
    const actual = result(['n'], [[2], [1]]);

    expect(
      compareResults(expected, actual, { orderSensitive: false }).passed,
    ).toBe(true);
    expect(
      compareResults(expected, actual, { orderSensitive: true }).passed,
    ).toBe(false);
  });

  it('fails when either side is truncated', () => {
    const expected = result(['n'], [[1]], true);
    const actual = result(['n'], [[1]]);
    const outcome = compareResults(expected, actual);
    expect(outcome.passed).toBe(false);
    expect(outcome.diff.message).toMatch(/truncated/i);
  });

  it('reads options from TaskCheck via compareWithTaskCheck', () => {
    const expected = result(['n'], [[1.0]]);
    const actual = result(['n'], [[1.005]]);
    expect(
      compareWithTaskCheck(expected, actual, {
        order_sensitive: false,
        float_epsilon: 0.01,
        match_column_names: true,
      }).passed,
    ).toBe(true);
  });

  it('enforces match_column_names from TaskCheck', () => {
    const expected = result(['n'], [[1]]);
    const actual = result(['count'], [[1]]);
    expect(
      compareWithTaskCheck(expected, actual, {
        order_sensitive: false,
        float_epsilon: 0.01,
        match_column_names: true,
      }).passed,
    ).toBe(false);
  });
});
