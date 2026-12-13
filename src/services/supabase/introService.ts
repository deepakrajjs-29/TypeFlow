import type { IntroMetrics, IntroPersistenceResult } from '../../types';
import { getSupabaseClient, isSupabaseConfigured } from './client';

const SESSION_KEY = 'typeflow_intro_session_id';

/**
 * Generates or retrieves a session identifier for the current browser session.
 */
export function getIntroSessionIdentifier(): string {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const existing = window.sessionStorage.getItem(SESSION_KEY);
      if (existing) {
        return existing;
      }
      const generated =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `tf-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem(SESSION_KEY, generated);
      return generated;
    }
  } catch {
    // Fallback if sessionStorage is unavailable
  }

  return `tf-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Persists the 15-second introductory typing text and metrics to Supabase
 * ONLY when consentGiven is true, Supabase is configured, and an authenticated user exists.
 * When consentGiven is false, neither typedText nor metrics are sent or retained.
 * Derives `user_id` strictly from the authenticated Supabase user (never client input).
 */
export async function saveIntroSession(params: {
  metrics: IntroMetrics;
  typedText: string;
  consentGiven: boolean;
}): Promise<IntroPersistenceResult> {
  const { metrics, typedText, consentGiven } = params;

  if (!consentGiven) {
    return {
      status: 'skipped',
      message: 'Introduction text and metrics kept locally (saving disabled).',
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      status: 'unavailable',
      message: 'Metrics calculated locally (cloud storage not configured).',
    };
  }

  const client = getSupabaseClient();
  if (!client) {
    return {
      status: 'unavailable',
      message: 'Metrics calculated locally.',
    };
  }

  try {
    const { data: userData, error: userError } = await client.auth.getUser();
    if (userError || !userData.user) {
      return {
        status: 'error',
        message:
          'Could not verify authenticated user for remote save; local summary is ready.',
      };
    }

    const sessionId = getIntroSessionIdentifier();
    const { error } = await client.from('intro_typing_sessions').insert({
      user_id: userData.user.id,
      session_id: sessionId,
      duration_seconds: metrics.durationSeconds,
      character_count: metrics.characterCount,
      correct_characters: metrics.correctCharacters,
      incorrect_characters: metrics.incorrectCharacters,
      backspace_count: metrics.backspaceCount,
      initial_wpm: metrics.initialWpm,
      initial_accuracy: metrics.initialAccuracy,
      typed_text: typedText,
    });

    if (error) {
      return {
        status: 'error',
        message: 'Could not save summary remotely; your local summary is ready.',
      };
    }

    return {
      status: 'saved',
      message:
        'Your 15-second introduction text and metrics were saved to your account.',
    };
  } catch {
    return {
      status: 'error',
      message: 'Network unavailable; your local summary is ready.',
    };
  }
}
