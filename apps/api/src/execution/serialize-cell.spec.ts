import { describe, expect, it } from 'vitest';
import { serializeCell } from './serialize-cell.js';

describe('serializeCell', () => {
  it('passes through primitives', () => {
    expect(serializeCell(null)).toBeNull();
    expect(serializeCell('a')).toBe('a');
    expect(serializeCell(1)).toBe(1);
    expect(serializeCell(true)).toBe(true);
  });

  it('serializes dates, bigints, buffers, and objects', () => {
    expect(serializeCell(new Date('2025-01-02T00:00:00.000Z'))).toBe(
      '2025-01-02T00:00:00.000Z',
    );
    expect(serializeCell(10n)).toBe(10);
    expect(serializeCell(Buffer.from('hi'))).toBe('6869');
    expect(serializeCell({ a: 1 })).toBe('{"a":1}');
  });
});
