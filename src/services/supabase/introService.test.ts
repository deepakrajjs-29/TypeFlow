import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as clientModule from './client';
import { saveIntroSession } from './introService';
import type { IntroMetrics } from '../../types';

const sampleMetrics: IntroMetrics = {
  durationSeconds: 15,
  characterCount: 39,
  correctCharacters: 39,
  incorrectCharacters: 0,
  backspaceCount: 0,
  pauseCount: 0,
  initialWpm: 31,
  initialAccuracy: 100,
};

describe('introService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('does not save typed_text or metrics when consent checkbox is unchecked', async () => {
    const insert = vi.fn();
    const from = vi.fn().mockReturnValue({ insert });
    vi.spyOn(clientModule, 'isSupabaseConfigured').mockReturnValue(true);
    vi.spyOn(clientModule, 'getSupabaseClient').mockReturnValue({
      from,
    } as never);

    const result = await saveIntroSession({
      metrics: sampleMetrics,
      typedText: 'I am Deepakraj, I am from Coimbatore.',
      consentGiven: false,
    });

    expect(result.status).toBe('skipped');
    expect(from).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
  });

  it('returns unavailable gracefully when Supabase env vars are not set', async () => {
    vi.spyOn(clientModule, 'isSupabaseConfigured').mockReturnValue(false);
    const result = await saveIntroSession({
      metrics: sampleMetrics,
      typedText: 'I am Deepakraj, I am from Coimbatore.',
      consentGiven: true,
    });
    expect(result.status).toBe('unavailable');
  });

  it('saves exact typed_text and metrics with authenticated user_id when consent is checked', async () => {
    const insert = vi.fn().mockResolvedValue({ error: null });
    const from = vi.fn().mockReturnValue({ insert });
    const getUser = vi.fn().mockResolvedValue({
      data: { user: { id: 'auth-user-99' } },
      error: null,
    });

    vi.spyOn(clientModule, 'isSupabaseConfigured').mockReturnValue(true);
    vi.spyOn(clientModule, 'getSupabaseClient').mockReturnValue({
      auth: { getUser },
      from,
    } as never);

    const result = await saveIntroSession({
      metrics: sampleMetrics,
      typedText: 'I am Deepakraj, I am from Coimbatore.',
      consentGiven: true,
    });

    expect(result.status).toBe('saved');
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 'auth-user-99',
        duration_seconds: 15,
        character_count: 39,
        typed_text: 'I am Deepakraj, I am from Coimbatore.',
      })
    );
  });
});
