import { describe, expect, it } from 'vitest';
import {
  compareWithPreviousAttempts,
  computePersonalBests,
} from './analytics';
import type { TypingSessionRecord } from '../types';

const makeSession = (
  overrides: Partial<TypingSessionRecord> = {}
): TypingSessionRecord => ({
  id: 's-1',
  passageId: 'p30-1',
  passageTitle: 'Morning Routine',
  category: 'Everyday English',
  difficulty: 'easy',
  durationSeconds: 30,
  netWpm: 50,
  rawWpm: 54,
  accuracy: 95,
  totalCharacters: 135,
  correctCharacters: 128,
  incorrectCharacters: 7,
  backspaceCount: 3,
  createdAt: '2026-12-13T10:00:00.000Z',
  ...overrides,
});

describe('analytics', () => {
  it('computes personal bests across durations and averages', () => {
    const sessions = [
      makeSession({ id: '1', durationSeconds: 30, netWpm: 62, accuracy: 98 }),
      makeSession({ id: '2', durationSeconds: 30, netWpm: 50, accuracy: 92 }),
      makeSession({ id: '3', durationSeconds: 60, netWpm: 56, accuracy: 96 }),
    ];

    const stats = computePersonalBests(sessions);
    expect(stats.bestNetWpm).toBe(62);
    expect(stats.bestAccuracy).toBe(98);
    expect(stats.bestByDuration[30]).toBe(62);
    expect(stats.bestByDuration[60]).toBe(56);
    expect(stats.totalTests).toBe(3);
    expect(stats.averageNetWpm).toBe(56);
    expect(stats.averageAccuracy).toBe(95);
  });

  it('compares latest attempt against previous attempts', () => {
    const previous = [
      makeSession({ id: 'old-1', durationSeconds: 30, netWpm: 55, accuracy: 94 }),
    ];
    const latest = makeSession({
      id: 'new-1',
      durationSeconds: 30,
      netWpm: 61,
      accuracy: 97,
    });

    const cmp = compareWithPreviousAttempts(latest, previous);
    expect(cmp.isNewBestWpm).toBe(true);
    expect(cmp.isNewBestAccuracy).toBe(true);
    expect(cmp.isNewDurationBest).toBe(true);
    expect(cmp.wpmDeltaFromPrevious).toBe(6);
    expect(cmp.accuracyDeltaFromPrevious).toBe(3);
  });
});
