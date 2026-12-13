import { PASSAGES } from '../../data/passages/passages';
import type {
  Passage,
  PassageCategory,
  PassageDifficulty,
  TestDurationSeconds,
} from '../../types';

const STORAGE_KEY_PREFIX = 'typeflow_recent_passages_';
const memoryHistory = new Map<TestDurationSeconds, string[]>();

function readRecentIds(duration: TestDurationSeconds): string[] {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const raw = window.sessionStorage.getItem(`${STORAGE_KEY_PREFIX}${duration}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((id): id is string => typeof id === 'string');
        }
      }
    }
  } catch {
    // Fallback to in-memory history
  }
  return memoryHistory.get(duration) ?? [];
}

function writeRecentIds(duration: TestDurationSeconds, ids: string[]): void {
  memoryHistory.set(duration, ids);
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(
        `${STORAGE_KEY_PREFIX}${duration}`,
        JSON.stringify(ids)
      );
    }
  } catch {
    // Ignore storage quota / security errors
  }
}

export interface PassageSelectionOptions {
  category?: PassageCategory | 'All';
  difficulty?: PassageDifficulty | 'All';
}

/**
 * Selects a passage for the given duration (and optional category/difficulty)
 * without immediate repetition. Uses controlled fallback if a narrow filter
 * has fewer passages, always preferring duration match and non-repetition.
 */
export function selectNextPassage(
  duration: TestDurationSeconds,
  excludePassageId?: string,
  options: PassageSelectionOptions = {}
): Passage {
  const { category = 'All', difficulty = 'All' } = options;

  const durationPool = PASSAGES.filter((p) => p.durationSeconds === duration);
  if (durationPool.length === 0) {
    throw new Error(`No passages configured for duration ${duration}s`);
  }

  // Narrow by category & difficulty with graceful fallback
  let pool = durationPool.filter(
    (p) =>
      (category === 'All' || p.category === category) &&
      (difficulty === 'All' || p.difficulty === difficulty)
  );

  if (pool.length === 0 && category !== 'All') {
    pool = durationPool.filter((p) => p.category === category);
  }
  if (pool.length === 0 && difficulty !== 'All') {
    pool = durationPool.filter((p) => p.difficulty === difficulty);
  }
  if (pool.length === 0) {
    pool = durationPool;
  }

  if (pool.length === 1) {
    if (excludePassageId && pool[0].id === excludePassageId) {
      const sameCategoryOther = durationPool.filter(
        (p) => p.category === category && p.id !== excludePassageId
      );
      if (sameCategoryOther.length > 0) {
        pool = sameCategoryOther;
      } else {
        const sameDurationOther = durationPool.filter(
          (p) => p.id !== excludePassageId
        );
        if (sameDurationOther.length > 0) {
          pool = sameDurationOther;
        }
      }
    }
    if (pool.length === 1) {
      return pool[0];
    }
  }

  const recentIds = readRecentIds(duration);
  const lastUsedId = excludePassageId ?? recentIds[recentIds.length - 1];

  let candidates = pool.filter((p) => !recentIds.includes(p.id));

  if (candidates.length === 0) {
    candidates = pool.filter((p) => p.id !== lastUsedId);
    if (candidates.length === 0) {
      candidates = pool;
    }
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    writeRecentIds(duration, [chosen.id]);
    return chosen;
  }

  if (lastUsedId) {
    const nonRepeating = candidates.filter((p) => p.id !== lastUsedId);
    if (nonRepeating.length > 0) {
      candidates = nonRepeating;
    }
  }

  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  writeRecentIds(duration, [...recentIds, chosen.id]);
  return chosen;
}

export function clearPassageHistory(duration?: TestDurationSeconds): void {
  if (duration !== undefined) {
    memoryHistory.delete(duration);
    try {
      window.sessionStorage.removeItem(`${STORAGE_KEY_PREFIX}${duration}`);
    } catch {
      // Ignore
    }
    return;
  }

  memoryHistory.clear();
  try {
    const durations: TestDurationSeconds[] = [30, 60, 120, 300];
    for (const d of durations) {
      window.sessionStorage.removeItem(`${STORAGE_KEY_PREFIX}${d}`);
    }
  } catch {
    // Ignore
  }
}
