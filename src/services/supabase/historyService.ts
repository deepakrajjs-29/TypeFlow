import type {
  Passage,
  PassageCategory,
  PassageDifficulty,
  TestDurationSeconds,
  TypingSessionRecord,
  TypingTestMetrics,
} from '../../types';
import { getSupabaseClient, isSupabaseConfigured } from './client';

const LOCAL_HISTORY_PREFIX = 'typeflow_history_';

function readLocalHistory(userId: string): TypingSessionRecord[] {
  try {
    const raw = window.localStorage.getItem(`${LOCAL_HISTORY_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TypingSessionRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalHistory(
  userId: string,
  records: TypingSessionRecord[]
): void {
  try {
    window.localStorage.setItem(
      `${LOCAL_HISTORY_PREFIX}${userId}`,
      JSON.stringify(records.slice(0, 100))
    );
  } catch {
    // Ignore storage errors
  }
}

export async function fetchTypingHistory(
  userId: string
): Promise<TypingSessionRecord[]> {
  const local = readLocalHistory(userId);
  if (!isSupabaseConfigured()) return local;

  const client = getSupabaseClient();
  if (!client) return local;

  try {
    const { data: userData, error: userErr } = await client.auth.getUser();
    if (userErr || !userData.user) return local;

    const { data, error } = await client
      .from('typing_sessions')
      .select('*')
      .eq('user_id', userData.user.id)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error || !data) {
      return local;
    }

    const mapped: TypingSessionRecord[] = data.map((row) => ({
      id: String(row.id),
      passageId: String(row.passage_id),
      passageTitle: String(row.passage_title),
      category: row.category as PassageCategory,
      difficulty: row.difficulty as PassageDifficulty,
      durationSeconds: Number(row.duration_seconds) as TestDurationSeconds,
      netWpm: Number(row.net_wpm),
      rawWpm: Number(row.raw_wpm),
      accuracy: Number(row.accuracy),
      totalCharacters: Number(row.total_characters),
      correctCharacters: Number(row.correct_characters),
      incorrectCharacters: Number(row.incorrect_characters),
      backspaceCount: Number(row.backspace_count),
      createdAt: String(row.created_at),
    }));

    writeLocalHistory(userData.user.id, mapped);
    return mapped;
  } catch {
    return local;
  }
}

export async function saveTypingSession(params: {
  userId: string;
  passage: Passage;
  metrics: TypingTestMetrics;
}): Promise<TypingSessionRecord> {
  const { userId, passage, metrics } = params;

  const fallbackRecord: TypingSessionRecord = {
    id:
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `local-${Date.now()}`,
    passageId: passage.id,
    passageTitle: passage.title,
    category: passage.category,
    difficulty: passage.difficulty,
    durationSeconds: metrics.durationSeconds,
    netWpm: metrics.netWpm,
    rawWpm: metrics.rawWpm,
    accuracy: metrics.accuracy,
    totalCharacters: metrics.totalTypedCharacters,
    correctCharacters: metrics.correctCharacters,
    incorrectCharacters: metrics.incorrectCharacters,
    backspaceCount: metrics.backspaceCount,
    createdAt: new Date().toISOString(),
  };

  const existingLocal = readLocalHistory(userId);
  writeLocalHistory(userId, [fallbackRecord, ...existingLocal]);

  if (!isSupabaseConfigured()) {
    return fallbackRecord;
  }

  const client = getSupabaseClient();
  if (!client) return fallbackRecord;

  try {
    const { data: userData, error: userErr } = await client.auth.getUser();
    if (userErr || !userData.user) return fallbackRecord;

    const { data, error } = await client
      .from('typing_sessions')
      .insert({
        user_id: userData.user.id,
        passage_id: passage.id,
        passage_title: passage.title,
        category: passage.category,
        difficulty: passage.difficulty,
        duration_seconds: metrics.durationSeconds,
        net_wpm: metrics.netWpm,
        raw_wpm: metrics.rawWpm,
        accuracy: metrics.accuracy,
        total_characters: metrics.totalTypedCharacters,
        correct_characters: metrics.correctCharacters,
        incorrect_characters: metrics.incorrectCharacters,
        backspace_count: metrics.backspaceCount,
      })
      .select()
      .single();

    if (error || !data) {
      return fallbackRecord;
    }

    const saved: TypingSessionRecord = {
      ...fallbackRecord,
      id: String(data.id),
      createdAt: String(data.created_at),
    };
    writeLocalHistory(userData.user.id, [saved, ...existingLocal]);
    return saved;
  } catch {
    return fallbackRecord;
  }
}
