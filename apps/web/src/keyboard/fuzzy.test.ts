import { describe, expect, it } from 'vitest';
import { fuzzyFilter, fuzzyScore } from './fuzzy';

describe('fuzzyScore', () => {
  it('matches subsequences', () => {
    expect(fuzzyScore('gby', 'group by')).not.toBeNull();
    expect(fuzzyScore('zzz', 'group by')).toBeNull();
  });

  it('ranks prefix higher', () => {
    const prefix = fuzzyScore('run', 'run query')!;
    const mid = fuzzyScore('run', 'query runner')!;
    expect(prefix).toBeGreaterThan(mid);
  });

  it('empty query scores 0', () => {
    expect(fuzzyScore('', 'anything')).toBe(0);
  });
});

describe('fuzzyFilter', () => {
  it('filters and sorts', () => {
    const items = ['Run query', 'Submit solution', 'Show Prompt tab'];
    expect(fuzzyFilter(items, 'run', (s) => s)[0]).toBe('Run query');
  });
});
