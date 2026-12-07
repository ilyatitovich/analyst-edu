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

export function rankProgress(xp: number): {
  name: string;
  xp: number;
  currentMinXp: number;
  nextName: string | null;
  nextMinXp: number | null;
} {
  let currentIndex = 0;
  for (let i = 0; i < RANK_THRESHOLDS.length; i += 1) {
    if (xp >= RANK_THRESHOLDS[i]!.minXp) {
      currentIndex = i;
    }
  }
  const current = RANK_THRESHOLDS[currentIndex]!;
  const next = RANK_THRESHOLDS[currentIndex + 1] ?? null;
  return {
    name: current.rank,
    xp,
    currentMinXp: current.minXp,
    nextName: next?.rank ?? null,
    nextMinXp: next?.minXp ?? null,
  };
}

/** XP for a first-time pass scales with difficulty. */
export function xpForDifficulty(difficulty: number): number {
  return difficulty * 20;
}
