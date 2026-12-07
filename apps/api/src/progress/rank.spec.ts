import { describe, expect, it } from 'vitest';
import { rankForXp, xpForDifficulty } from './rank.js';

describe('rankForXp', () => {
  it('maps XP thresholds to ranks', () => {
    expect(rankForXp(0)).toBe('Novice');
    expect(rankForXp(100)).toBe('Apprentice');
    expect(rankForXp(700)).toBe('Senior Analyst');
    expect(rankForXp(5000)).toBe('Staff');
  });
});

describe('xpForDifficulty', () => {
  it('scales with difficulty', () => {
    expect(xpForDifficulty(1)).toBe(20);
    expect(xpForDifficulty(5)).toBe(100);
  });
});
