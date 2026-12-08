/**
 * Simple subsequence fuzzy scorer.
 * Returns a score (higher is better) or null if no match.
 */
export function fuzzyScore(query: string, target: string): number | null {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const t = target.toLowerCase();

  let qi = 0;
  let score = 0;
  let consecutive = 0;
  let prevMatch = -2;

  for (let ti = 0; ti < t.length && qi < q.length; ti += 1) {
    if (t[ti] === q[qi]) {
      consecutive += 1;
      score += 10 + consecutive * 2;
      if (
        ti === 0 ||
        t[ti - 1] === ' ' ||
        t[ti - 1] === '-' ||
        t[ti - 1] === '/' ||
        t[ti - 1] === '(' ||
        t[ti - 1] === ':'
      ) {
        score += 8;
      }
      if (ti === prevMatch + 1) {
        score += 5;
      }
      prevMatch = ti;
      qi += 1;
    } else {
      consecutive = 0;
    }
  }

  if (qi < q.length) return null;
  score -= t.length - q.length;
  if (t.startsWith(q)) score += 20;
  return score;
}

export function fuzzyFilter<T>(
  items: T[],
  query: string,
  getText: (item: T) => string,
): T[] {
  if (!query.trim()) return items;
  return items
    .map((item) => ({ item, score: fuzzyScore(query, getText(item)) }))
    .filter(
      (entry): entry is { item: T; score: number } => entry.score !== null,
    )
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);
}
