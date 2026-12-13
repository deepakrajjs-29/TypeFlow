import { beforeEach, describe, expect, it } from 'vitest';
import { PASSAGES } from '../../data/passages/passages';
import { clearPassageHistory, selectNextPassage } from './passageSelector';

describe('passageSelector', () => {
  beforeEach(() => {
    clearPassageHistory();
  });

  it('has unique passage IDs across the entire passage bank', () => {
    const ids = PASSAGES.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('never repeats the same passage immediately for 30s tests', () => {
    const first = selectNextPassage(30);
    const second = selectNextPassage(30, first.id);
    const third = selectNextPassage(30, second.id);

    expect(second.id).not.toBe(first.id);
    expect(third.id).not.toBe(second.id);
    expect(third.id).not.toBe(first.id);
  });

  it('performs controlled fallback without immediate repetition when bank is exhausted', () => {
    const poolSize = PASSAGES.filter((p) => p.durationSeconds === 30).length;
    const seen: string[] = [];

    for (let i = 0; i < poolSize + 3; i++) {
      const prevId = seen[seen.length - 1];
      const next = selectNextPassage(30, prevId);
      if (prevId) {
        expect(next.id).not.toBe(prevId);
      }
      seen.push(next.id);
    }
  });

  it('filters passages by category and difficulty with graceful fallback', () => {
    const tech = selectNextPassage(30, undefined, {
      category: 'Technology',
      difficulty: 'hard',
    });
    expect(tech.durationSeconds).toBe(30);
    expect(tech.category).toBe('Technology');
    expect(tech.difficulty).toBe('hard');
  });
});
