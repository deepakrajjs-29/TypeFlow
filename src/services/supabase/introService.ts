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
 * Persists 15-second introductory typing metrics to Supabase
 * ONLY when the user has explicitly consented, Supabase is configured,
 * and an authenticated user session exists.
 * Derives `user_id` strictly from the authenticated Supabase user (never client input).
 * Never throws: failures are returned gracefully so the user experience continues.
 */
export async function saveIntroSession(params: {
  metrics: IntroMetrics;
  consentGiven: boolean;
}): Promise<IntroPersistenceResult> {
  const { metrics, consentGiven } = params;

  if (!consentGiven) {
    return {
      status: 'skipped',
      message: 'Metrics kept locally (consent not selected).',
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
        message: 'Could not verify authenticated user for remote save; local summary is ready.',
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
    });

    if (error) {
      return {
        status: 'error',
        message: 'Could not save summary remotely; your local summary is ready.',
      };
    }

    return {
      status: 'saved',
      message: 'Introductory metrics saved to your account.',
    };
  } catch {
    return {
      status: 'error',
      message: 'Network unavailable; your local summary is ready.',
    };
  }
}
