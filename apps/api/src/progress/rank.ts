const RANK_THRESHOLDS: Array<{ minXp: number; rank: string }> = [
  { minXp: 0, rank: 'Novice' },
  { minXp: 100, rank: 'Apprentice' },
  { minXp: 300, rank: 'Analyst' },
  { minXp: 700, rank: 'Senior Analyst' },
  { minXp: 1500, rank: 'Principal' },
  { minXp: 3000, rank: 'Staff' },
];

export function rankForXp(xp: number): string {
  let current = RANK_THRESHOLDS[0]!.rank;
  for (const entry of RANK_THRESHOLDS) {
    if (xp >= entry.minXp) {
      current = entry.rank;
    }
  }
  return current;
}

/** XP for a first-time pass scales with difficulty. */
export function xpForDifficulty(difficulty: number): number {
  return difficulty * 20;
}
