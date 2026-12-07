import { describe, expect, it } from 'vitest';
import {
  difficultyBucket,
  languageKeyFromPass,
  longestStreak,
} from './profile-stats.js';

describe('difficultyBucket', () => {
  it('maps 1–2 easy, 3 medium, 4+ hard', () => {
    expect(difficultyBucket(1)).toBe('easy');
    expect(difficultyBucket(2)).toBe('easy');
    expect(difficultyBucket(3)).toBe('medium');
    expect(difficultyBucket(4)).toBe('hard');
    expect(difficultyBucket(5)).toBe('hard');
  });
});

describe('longestStreak', () => {
  it('returns 0 for empty activity', () => {
    expect(longestStreak([])).toBe(0);
    expect(longestStreak([{ date: '2026-01-01', count: 0 }])).toBe(0);
  });

  it('counts consecutive active days and resets on gaps', () => {
    const days = [
      { date: '2026-01-01', count: 2 },
      { date: '2026-01-02', count: 1 },
      { date: '2026-01-03', count: 4 },
      { date: '2026-01-05', count: 1 },
      { date: '2026-01-06', count: 1 },
    ];
    expect(longestStreak(days)).toBe(3);
  });
});

describe('languageKeyFromPass', () => {
  it('prefers dialect for SQL', () => {
    expect(
      languageKeyFromPass({
        dialect: 'postgres',
        runtime: 'sql',
        kind: 'kata',
      }),
    ).toBe('postgres');
  });

  it('falls back to runtime for python/excel', () => {
    expect(
      languageKeyFromPass({
        dialect: null,
        runtime: 'python',
        kind: 'kata',
      }),
    ).toBe('python');
    expect(
      languageKeyFromPass({
        dialect: null,
        runtime: 'excel',
        kind: 'project',
      }),
    ).toBe('excel');
  });

  it('maps chart check mode', () => {
    expect(
      languageKeyFromPass({
        dialect: null,
        runtime: 'sql',
        kind: 'project',
        checkMode: 'chart',
      }),
    ).toBe('chart');
  });
});
