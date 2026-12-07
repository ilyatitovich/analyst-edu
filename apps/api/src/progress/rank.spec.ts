import { describe, expect, it } from 'vitest';
import { rankForXp, rankProgress, xpForDifficulty } from './rank.js';

describe('rankForXp', () => {
  it('maps XP thresholds to ranks', () => {
    expect(rankForXp(0)).toBe('Novice');
    expect(rankForXp(100)).toBe('Apprentice');
    expect(rankForXp(700)).toBe('Senior Analyst');
    expect(rankForXp(5000)).toBe('Staff');
  });
});

describe('rankProgress', () => {
  it('exposes current and next thresholds', () => {
    expect(rankProgress(0)).toEqual({
      name: 'Novice',
      xp: 0,
      currentMinXp: 0,
      nextName: 'Apprentice',
      nextMinXp: 100,
    });
    expect(rankProgress(100)).toEqual({
      name: 'Apprentice',
      xp: 100,
      currentMinXp: 100,
      nextName: 'Analyst',
      nextMinXp: 300,
    });
  });

  it('has no next rank at the top', () => {
    expect(rankProgress(3000)).toEqual({
      name: 'Staff',
      xp: 3000,
      currentMinXp: 3000,
      nextName: null,
      nextMinXp: null,
    });
  });
});

describe('xpForDifficulty', () => {
  it('scales with difficulty', () => {
    expect(xpForDifficulty(1)).toBe(20);
    expect(xpForDifficulty(5)).toBe(100);
  });
});
