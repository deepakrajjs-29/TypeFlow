import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from '@supabase/supabase-js';
import * as clientModule from './client';
import { getOrCreateProfile } from './profileService';

const mockUser = {
  id: 'user-123',
  email: 'deepak@example.com',
  user_metadata: { full_name: 'Deepak Raj' },
} as unknown as User;

describe('profileService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns existing profile for authenticated user', async () => {
    const maybeSingle = vi.fn().mockResolvedValue({
      data: {
        id: 'user-123',
        full_name: 'Deepak Raj',
        email: 'deepak@example.com',
      },
      error: null,
    });
    const eq = vi.fn().mockReturnValue({ maybeSingle });
    const select = vi.fn().mockReturnValue({ eq });
    const from = vi.fn().mockReturnValue({ select });

    vi.spyOn(clientModule, 'getSupabaseClient').mockReturnValue({
      from,
    } as never);

    const res = await getOrCreateProfile(mockUser);
    expect(res.profile?.id).toBe('user-123');
    expect(res.profile?.full_name).toBe('Deepak Raj');
    expect(eq).toHaveBeenCalledWith('id', 'user-123');
  });

  it('creates profile using upsert onConflict id when missing', async () => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: null, error: null });
    const eq = vi.fn().mockReturnValue({ maybeSingle });
    const select = vi.fn().mockReturnValue({ eq });

    const single = vi.fn().mockResolvedValue({
      data: {
        id: 'user-123',
        full_name: 'Deepak Raj',
        email: 'deepak@example.com',
      },
      error: null,
    });
    const upsertSelect = vi.fn().mockReturnValue({ single });
    const upsert = vi.fn().mockReturnValue({ select: upsertSelect });
    const from = vi.fn().mockReturnValue({ select, upsert });

    vi.spyOn(clientModule, 'getSupabaseClient').mockReturnValue({
      from,
    } as never);

    const res = await getOrCreateProfile(mockUser);
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'user-123',
        full_name: 'Deepak Raj',
      }),
      { onConflict: 'id' }
    );
    expect(res.profile?.full_name).toBe('Deepak Raj');
  });
});
