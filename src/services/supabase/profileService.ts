import type { User } from '@supabase/supabase-js';
import type { UserProfile } from '../../types';
import { getSupabaseClient } from './client';

export interface ProfileResult {
  profile: UserProfile | null;
  error?: string;
}

/**
 * Loads the authenticated user's profile from `public.profiles`.
 * If the profile row does not yet exist (e.g., created before trigger setup),
 * upserts it safely using `onConflict: 'id'` to prevent duplicates.
 * Always derives ownership from the authenticated `user.id`.
 */
export async function getOrCreateProfile(user: User): Promise<ProfileResult> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      profile: null,
      error: 'Supabase is not configured.',
    };
  }

  const fallbackName =
    (typeof user.user_metadata?.full_name === 'string' &&
      user.user_metadata.full_name.trim()) ||
    user.email?.split('@')[0] ||
    'TypeFlow User';

  try {
    const { data: existing, error: selectError } = await client
      .from('profiles')
      .select('id, full_name, email, created_at, updated_at')
      .eq('id', user.id)
      .maybeSingle();

    if (selectError) {
      return {
        profile: {
          id: user.id,
          full_name: fallbackName,
          email: user.email ?? null,
        },
        error: 'Could not load saved profile; using account name.',
      };
    }

    if (existing) {
      return { profile: existing as UserProfile };
    }

    const { data: upserted, error: upsertError } = await client
      .from('profiles')
      .upsert(
        {
          id: user.id,
          full_name: fallbackName,
          email: user.email ?? null,
        },
        { onConflict: 'id' }
      )
      .select('id, full_name, email, created_at, updated_at')
      .single();

    if (upsertError || !upserted) {
      return {
        profile: {
          id: user.id,
          full_name: fallbackName,
          email: user.email ?? null,
        },
        error: 'Could not save profile record; using account name.',
      };
    }

    return { profile: upserted as UserProfile };
  } catch {
    return {
      profile: {
        id: user.id,
        full_name: fallbackName,
        email: user.email ?? null,
      },
      error: 'Network error while loading profile.',
    };
  }
}
