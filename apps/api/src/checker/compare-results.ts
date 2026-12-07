import type {
  QueryCell,
  QueryResult,
  ResultDiff,
  TaskCheck,
} from '@analyst-edu/shared';

const MAX_DIFF_ROWS = 10;

export interface CompareOptions {
  orderSensitive?: boolean;
  floatEpsilon?: number;
  /** When true (default), expected column aliases must match (case-insensitive). */
  matchColumnNames?: boolean;
}

export interface CompareOutcome {
  passed: boolean;
  diff: ResultDiff;
}

/** Compare two query results using task check options. */
export function compareResults(
  expected: QueryResult,
  actual: QueryResult,
  options: CompareOptions = {},
): CompareOutcome {
  const orderSensitive = options.orderSensitive ?? false;
  const floatEpsilon = options.floatEpsilon ?? 0.01;
  const matchColumnNames = options.matchColumnNames ?? true;

  if (expected.truncated || actual.truncated) {
    return fail(
      'Result was truncated; increase the row limit or tighten the query',
    );
  }

  if (expected.columns.length !== actual.columns.length) {
    return {
      passed: false,
      diff: {
        missingRows: [],
        extraRows: [],
        wrongColumns: [
          `expected ${expected.columns.length} column(s), got ${actual.columns.length}`,
        ],
        message: 'Column count mismatch',
      },
    };
  }

  if (matchColumnNames) {
    const wrongColumns: string[] = [];
    for (let i = 0; i < expected.columns.length; i++) {
      const want = expected.columns[i]!.name;
      const got = actual.columns[i]!.name;
      if (want.toLowerCase() !== got.toLowerCase()) {
        wrongColumns.push(`column ${i + 1}: expected "${want}", got "${got}"`);
      }
    }
    if (wrongColumns.length > 0) {
      return {
        passed: false,
        diff: {
          missingRows: [],
          extraRows: [],
          wrongColumns,
          message: 'Column name mismatch',
        },
      };
    }
  }

  const expectedRows = expected.rows.map((row) => normalizeRow(row));
  const actualRows = actual.rows.map((row) => normalizeRow(row));

  if (orderSensitive) {
    return compareOrdered(expectedRows, actualRows, floatEpsilon);
  }
  return compareUnordered(expectedRows, actualRows, floatEpsilon);
}

/** Convenience wrapper that reads compare options from a TaskCheck. */
export function compareWithTaskCheck(
  expected: QueryResult,
  actual: QueryResult,
  check: Pick<
    TaskCheck,
    'order_sensitive' | 'float_epsilon' | 'match_column_names'
  >,
): CompareOutcome {
  return compareResults(expected, actual, {
    orderSensitive: check.order_sensitive,
    floatEpsilon: check.float_epsilon,
    matchColumnNames: check.match_column_names,
  });
}

function compareOrdered(
  expectedRows: QueryCell[][],
  actualRows: QueryCell[][],
  floatEpsilon: number,
): CompareOutcome {
  const missingRows: QueryCell[][] = [];
  const extraRows: QueryCell[][] = [];
  const maxLen = Math.max(expectedRows.length, actualRows.length);

  for (let i = 0; i < maxLen; i++) {
    const expected = expectedRows[i];
    const actual = actualRows[i];
    if (expected === undefined) {
      extraRows.push(actual!);
      continue;
    }
    if (actual === undefined) {
      missingRows.push(expected);
      continue;
    }
    if (!rowsEqual(expected, actual, floatEpsilon)) {
      missingRows.push(expected);
      extraRows.push(actual);
    }
  }

  if (missingRows.length === 0 && extraRows.length === 0) {
    return pass();
  }

  return {
    passed: false,
    diff: {
      missingRows: missingRows.slice(0, MAX_DIFF_ROWS),
      extraRows: extraRows.slice(0, MAX_DIFF_ROWS),
      wrongColumns: [],
      message: summarizeRowDiff(missingRows.length, extraRows.length),
    },
  };
}

function compareUnordered(
  expectedRows: QueryCell[][],
  actualRows: QueryCell[][],
  floatEpsilon: number,
): CompareOutcome {
  const remaining = actualRows.map((row, index) => ({ row, index, used: false }));
  const missingRows: QueryCell[][] = [];

  for (const expected of expectedRows) {
    const matchIndex = remaining.findIndex(
      (candidate) =>
        !candidate.used && rowsEqual(expected, candidate.row, floatEpsilon),
    );
    if (matchIndex === -1) {
      missingRows.push(expected);
    } else {
      remaining[matchIndex]!.used = true;
    }
  }

  const extraRows = remaining
    .filter((candidate) => !candidate.used)
    .map((candidate) => candidate.row);

  if (missingRows.length === 0 && extraRows.length === 0) {
    return pass();
  }

  return {
    passed: false,
    diff: {
      missingRows: missingRows.slice(0, MAX_DIFF_ROWS),
      extraRows: extraRows.slice(0, MAX_DIFF_ROWS),
      wrongColumns: [],
      message: summarizeRowDiff(missingRows.length, extraRows.length),
    },
  };
}

export function cellsEqual(
  a: QueryCell,
  b: QueryCell,
  floatEpsilon: number,
): boolean {
  if (a === b) {
    return true;
  }
  if (a === null || b === null) {
    return a === b;
  }
  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) && Number.isNaN(b)) {
      return true;
    }
    return Math.abs(a - b) <= floatEpsilon;
  }
  if (typeof a === 'boolean' && typeof b === 'number') {
    return (a ? 1 : 0) === b;
  }
  if (typeof b === 'boolean' && typeof a === 'number') {
    return (b ? 1 : 0) === a;
  }
  if (typeof a === 'string' && typeof b === 'string') {
    return a === b;
  }
  // Numeric strings vs numbers (e.g. driver quirks)
  const aNum = coerceNumber(a);
  const bNum = coerceNumber(b);
  if (aNum !== undefined && bNum !== undefined) {
    return Math.abs(aNum - bNum) <= floatEpsilon;
  }
  return false;
}

export function rowsEqual(
  a: QueryCell[],
  b: QueryCell[],
  floatEpsilon: number,
): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (!cellsEqual(a[i]!, b[i]!, floatEpsilon)) {
      return false;
    }
  }
  return true;
}

/** Normalize cells for stable comparison (trim strings, -0 → 0). */
export function normalizeCell(cell: QueryCell): QueryCell {
  if (typeof cell === 'string') {
    return cell.trim();
  }
  if (typeof cell === 'number' && Object.is(cell, -0)) {
    return 0;
  }
  return cell;
}

export function normalizeRow(row: QueryCell[]): QueryCell[] {
  return row.map(normalizeCell);
}

function coerceNumber(value: QueryCell): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function pass(): CompareOutcome {
  return {
    passed: true,
    diff: {
      missingRows: [],
      extraRows: [],
      wrongColumns: [],
    },
  };
}

function fail(message: string): CompareOutcome {
  return {
    passed: false,
    diff: {
      missingRows: [],
      extraRows: [],
      wrongColumns: [],
      message,
    },
  };
}

function summarizeRowDiff(missing: number, extra: number): string {
  const parts: string[] = [];
  if (missing > 0) {
    parts.push(`${missing} missing row(s)`);
  }
  if (extra > 0) {
    parts.push(`${extra} extra row(s)`);
  }
  return parts.join(', ') || 'Row mismatch';
}
