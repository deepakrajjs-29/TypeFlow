import {
  DEFAULT_PREFERENCES,
  type CursorStyle,
  type TextScale,
  type TypingPreferences,
} from '../../types';
import { getSupabaseClient, isSupabaseConfigured } from './client';

const LOCAL_PREFS_PREFIX = 'typeflow_prefs_';

function readLocalPreferences(userId: string): TypingPreferences {
  try {
    const raw = window.localStorage.getItem(`${LOCAL_PREFS_PREFIX}${userId}`);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<TypingPreferences>;
    return {
      soundEnabled: Boolean(parsed.soundEnabled ?? DEFAULT_PREFERENCES.soundEnabled),
      cursorStyle: (parsed.cursorStyle ?? DEFAULT_PREFERENCES.cursorStyle) as CursorStyle,
      highlightErrors: Boolean(
        parsed.highlightErrors ?? DEFAULT_PREFERENCES.highlightErrors
      ),
      showLiveWpm: Boolean(parsed.showLiveWpm ?? DEFAULT_PREFERENCES.showLiveWpm),
      textScale: (parsed.textScale ?? DEFAULT_PREFERENCES.textScale) as TextScale,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function writeLocalPreferences(userId: string, prefs: TypingPreferences): void {
  try {
    window.localStorage.setItem(
      `${LOCAL_PREFS_PREFIX}${userId}`,
      JSON.stringify(prefs)
    );
  } catch {
    // Ignore storage errors
  }
}

export async function loadUserPreferences(
  userId: string
): Promise<TypingPreferences> {
  const local = readLocalPreferences(userId);
  if (!isSupabaseConfigured()) return local;

  const client = getSupabaseClient();
  if (!client) return local;

  try {
    const { data: userData, error: userErr } = await client.auth.getUser();
    if (userErr || !userData.user) return local;

    const { data, error } = await client
      .from('user_preferences')
      .select(
        'sound_enabled, cursor_style, highlight_errors, show_live_wpm, text_scale'
      )
      .eq('user_id', userData.user.id)
      .maybeSingle();

    if (error || !data) return local;

    const prefs: TypingPreferences = {
      soundEnabled: Boolean(data.sound_enabled),
      cursorStyle: data.cursor_style as CursorStyle,
      highlightErrors: Boolean(data.highlight_errors),
      showLiveWpm: Boolean(data.show_live_wpm),
      textScale: data.text_scale as TextScale,
    };

    writeLocalPreferences(userData.user.id, prefs);
    return prefs;
  } catch {
    return local;
  }
}

export async function saveUserPreferences(
  userId: string,
  prefs: TypingPreferences
): Promise<void> {
  writeLocalPreferences(userId, prefs);

  if (!isSupabaseConfigured()) return;
  const client = getSupabaseClient();
  if (!client) return;

  try {
    const { data: userData, error: userErr } = await client.auth.getUser();
    if (userErr || !userData.user) return;

    await client.from('user_preferences').upsert(
      {
        user_id: userData.user.id,
        sound_enabled: prefs.soundEnabled,
        cursor_style: prefs.cursorStyle,
        highlight_errors: prefs.highlightErrors,
        show_live_wpm: prefs.showLiveWpm,
        text_scale: prefs.textScale,
      },
      { onConflict: 'user_id' }
    );
  } catch {
    // Local cache already updated
  }
}
