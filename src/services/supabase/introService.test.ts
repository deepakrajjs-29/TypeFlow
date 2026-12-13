import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as clientModule from './client';
import { saveIntroSession } from './introService';
import type { IntroMetrics } from '../../types';

const sampleMetrics: IntroMetrics = {
  durationSeconds: 15,
  characterCount: 42,
  correctCharacters: 42,
  incorrectCharacters: 2,
  backspaceCount: 2,
  pauseCount: 1,
  initialWpm: 34,
  initialAccuracy: 95,
};

describe('introService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('skips remote persistence when user consent is not given', async () => {
    const result = await saveIntroSession({
      metrics: sampleMetrics,
      consentGiven: false,
    });
    expect(result.status).toBe('skipped');
  });

  it('returns unavailable gracefully when Supabase env vars are not set', async () => {
    vi.spyOn(clientModule, 'isSupabaseConfigured').mockReturnValue(false);
    const result = await saveIntroSession({
      metrics: sampleMetrics,
      consentGiven: true,
    });
    expect(result.status).toBe('unavailable');
  });

  it('associates consented intro metrics with authenticated user_id', async () => {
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
      consentGiven: true,
    });

    expect(result.status).toBe('saved');
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 'auth-user-99',
        duration_seconds: 15,
        character_count: 42,
      })
    );
  });
});
