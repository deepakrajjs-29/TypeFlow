import type {
  PersonalBestStats,
  TestDurationSeconds,
  TypingSessionRecord,
} from '../types';

/**
 * Computes personal best WPM, accuracy, best WPM per duration, and averages
 * from a user's historical typing sessions.
 */
export function computePersonalBests(
  sessions: TypingSessionRecord[]
): PersonalBestStats {
  if (sessions.length === 0) {
    return {
      bestNetWpm: 0,
      bestAccuracy: 0,
      bestByDuration: {},
      totalTests: 0,
      averageNetWpm: 0,
      averageAccuracy: 0,
    };
  }

  let bestNetWpm = 0;
  let bestAccuracy = 0;
  let totalWpm = 0;
  let totalAccuracy = 0;
  const bestByDuration: Partial<Record<TestDurationSeconds, number>> = {};

  for (const s of sessions) {
    if (s.netWpm > bestNetWpm) bestNetWpm = s.netWpm;
    if (s.accuracy > bestAccuracy) bestAccuracy = s.accuracy;
    totalWpm += s.netWpm;
    totalAccuracy += s.accuracy;

    const currentDurBest = bestByDuration[s.durationSeconds] ?? 0;
    if (s.netWpm > currentDurBest) {
      bestByDuration[s.durationSeconds] = s.netWpm;
    }
  }

  return {
    bestNetWpm,
    bestAccuracy,
    bestByDuration,
    totalTests: sessions.length,
    averageNetWpm: Math.round(totalWpm / sessions.length),
    averageAccuracy: Math.round(totalAccuracy / sessions.length),
  };
}

export interface AttemptComparison {
  isNewBestWpm: boolean;
  isNewBestAccuracy: boolean;
  isNewDurationBest: boolean;
  wpmDeltaFromPrevious: number | null;
  accuracyDeltaFromPrevious: number | null;
}

/**
 * Compares the latest session against prior sessions (excluding the latest).
 */
export function compareWithPreviousAttempts(
  latest: TypingSessionRecord,
  previousSessions: TypingSessionRecord[]
): AttemptComparison {
  if (previousSessions.length === 0) {
    return {
      isNewBestWpm: latest.netWpm > 0,
      isNewBestAccuracy: latest.accuracy > 0,
      isNewDurationBest: latest.netWpm > 0,
      wpmDeltaFromPrevious: null,
      accuracyDeltaFromPrevious: null,
    };
  }

  const priorBests = computePersonalBests(previousSessions);
  const mostRecent = previousSessions[0];
  const priorDurBest = priorBests.bestByDuration[latest.durationSeconds] ?? 0;

  return {
    isNewBestWpm: latest.netWpm > priorBests.bestNetWpm,
    isNewBestAccuracy: latest.accuracy > priorBests.bestAccuracy,
    isNewDurationBest: latest.netWpm > priorDurBest,
    wpmDeltaFromPrevious: latest.netWpm - mostRecent.netWpm,
    accuracyDeltaFromPrevious: latest.accuracy - mostRecent.accuracy,
  };
}
