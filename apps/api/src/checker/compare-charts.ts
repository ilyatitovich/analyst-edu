import type { ChartSpec } from '@analyst-edu/shared';

export interface ChartCompareResult {
  passed: boolean;
  message?: string;
  mismatches: string[];
}

type Encoding = {
  field?: string;
  aggregate?: string;
  type?: string;
  sort?: string;
};

type NormalizedChart = {
  mark: string;
  encodings: {
    x?: Encoding;
    y?: Encoding;
    color?: Encoding;
    facet?: Encoding;
  };
  title?: string | null;
};

function normalizeMark(mark: string): string {
  const m = mark.toLowerCase();
  if (m === 'column') return 'bar';
  if (m === 'circle') return 'point';
  return m;
}

function normalizeLearnerChart(raw: unknown): NormalizedChart | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const mark =
    typeof obj.mark === 'string'
      ? obj.mark
      : typeof obj.mark === 'object' &&
          obj.mark &&
          'type' in (obj.mark as object)
        ? String((obj.mark as { type: unknown }).type)
        : null;
  if (!mark) return null;

  const encodingsRaw =
    (obj.encodings as Record<string, Encoding> | undefined) ??
    (obj.encoding as Record<string, Encoding> | undefined) ??
    {};

  const pick = (ch?: Encoding): Encoding | undefined => {
    if (!ch) return undefined;
    return {
      field: ch.field,
      aggregate: ch.aggregate,
      type: ch.type,
      sort: typeof ch.sort === 'string' ? ch.sort : undefined,
    };
  };

  return {
    mark: normalizeMark(mark),
    encodings: {
      x: pick(encodingsRaw.x),
      y: pick(encodingsRaw.y),
      color: pick(encodingsRaw.color),
      facet: pick(encodingsRaw.facet),
    },
    title: typeof obj.title === 'string' ? obj.title : null,
  };
}

function encodingMatches(
  expected: Encoding | undefined,
  actual: Encoding | undefined,
  channel: string,
  mismatches: string[],
): void {
  if (!expected) return;
  if (!actual) {
    mismatches.push(`Missing encoding: ${channel}`);
    return;
  }
  if (expected.field && expected.field !== actual.field) {
    mismatches.push(
      `${channel}.field: expected ${expected.field}, got ${actual.field ?? 'none'}`,
    );
  }
  if (expected.aggregate && expected.aggregate !== actual.aggregate) {
    mismatches.push(
      `${channel}.aggregate: expected ${expected.aggregate}, got ${actual.aggregate ?? 'none'}`,
    );
  }
  if (expected.type && expected.type !== actual.type) {
    mismatches.push(
      `${channel}.type: expected ${expected.type}, got ${actual.type ?? 'none'}`,
    );
  }
  if (expected.sort && expected.sort !== actual.sort) {
    mismatches.push(
      `${channel}.sort: expected ${expected.sort}, got ${actual.sort ?? 'none'}`,
    );
  }
}

/** Compare a learner chart description against the reference ChartSpec. */
export function compareCharts(
  expected: ChartSpec,
  actualRaw: unknown,
): ChartCompareResult {
  const actual = normalizeLearnerChart(actualRaw);
  const mismatches: string[] = [];

  if (!actual) {
    return {
      passed: false,
      message: 'Could not parse chart description',
      mismatches: ['invalid chart payload'],
    };
  }

  const allowed = new Set(
    (expected.mark_allowlist?.length
      ? expected.mark_allowlist
      : [expected.mark]
    ).map(normalizeMark),
  );
  if (!allowed.has(normalizeMark(actual.mark))) {
    mismatches.push(
      `mark: expected one of [${[...allowed].join(', ')}], got ${actual.mark}`,
    );
  }

  encodingMatches(expected.encodings.x, actual.encodings.x, 'x', mismatches);
  encodingMatches(expected.encodings.y, actual.encodings.y, 'y', mismatches);
  encodingMatches(
    expected.encodings.color,
    actual.encodings.color,
    'color',
    mismatches,
  );
  encodingMatches(
    expected.encodings.facet,
    actual.encodings.facet,
    'facet',
    mismatches,
  );

  if (expected.require_title) {
    const want = expected.title?.toLowerCase().trim();
    const got = actual.title?.toLowerCase().trim();
    if (!got) {
      mismatches.push('title is required');
    } else if (want && got !== want) {
      mismatches.push(`title: expected "${expected.title}", got "${actual.title}"`);
    }
  }

  return {
    passed: mismatches.length === 0,
    message:
      mismatches.length === 0
        ? undefined
        : mismatches.slice(0, 5).join('; '),
    mismatches,
  };
}
