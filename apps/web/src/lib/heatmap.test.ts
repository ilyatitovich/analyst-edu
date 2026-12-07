import { describe, expect, it } from 'vitest';
import { buildHeatmapGrid, intensityLevel } from './heatmap';

describe('intensityLevel', () => {
  it('returns 0 for empty days', () => {
    expect(intensityLevel(0, 10)).toBe(0);
  });

  it('scales relative to max', () => {
    expect(intensityLevel(1, 4)).toBe(1);
    expect(intensityLevel(2, 4)).toBe(2);
    expect(intensityLevel(3, 4)).toBe(3);
    expect(intensityLevel(4, 4)).toBe(4);
  });
});

describe('buildHeatmapGrid', () => {
  it('aligns columns to weeks starting Sunday and fills empty days', () => {
    // 2026-01-07 is Wednesday
    const weeks = buildHeatmapGrid(
      [{ date: '2026-01-07', count: 3 }],
      '2026-01-07',
      7,
    );

    expect(weeks.length).toBeGreaterThan(0);
    expect(weeks[0]!.length).toBe(7);

    const flat = weeks.flat().filter((c) => c.inRange);
    expect(flat).toHaveLength(7);
    const hit = flat.find((c) => c.date === '2026-01-07');
    expect(hit?.count).toBe(3);
    expect(flat.filter((c) => c.date !== '2026-01-07').every((c) => c.count === 0)).toBe(
      true,
    );

    // First column starts on Sunday
    expect(new Date(`${weeks[0]![0]!.date}T00:00:00Z`).getUTCDay()).toBe(0);
  });
});
