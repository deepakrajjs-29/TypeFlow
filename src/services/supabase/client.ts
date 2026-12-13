import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;

function getEnvConfig(): { url: string; anonKey: string } {
  const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
  const anonKey =
    (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';
  return { url, anonKey };
}

/**
 * Returns true if Supabase public environment variables are configured.
 */
export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getEnvConfig();
  return url.length > 0 && anonKey.length > 0;
}

/**
 * Returns a configured Supabase client with secure session persistence
 * and automatic token refresh enabled, or null when credentials are missing.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }

  if (!cachedClient) {
    const { url, anonKey } = getEnvConfig();
    cachedClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }

  return cachedClient;
}

/**
 * Clears cached client instance (used in tests when env vars change).
 */
export function resetSupabaseClientCache(): void {
  cachedClient = null;
}
