import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from './client';

export interface AuthActionResult {
  success: boolean;
  user?: User | null;
  session?: Session | null;
  requiresEmailVerification?: boolean;
  error?: string;
}

const NOT_CONFIGURED_ERROR =
  'Authentication service is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.';

function mapAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Invalid email address or password. Please check your credentials and try again.';
  }
  if (
    lower.includes('user already registered') ||
    lower.includes('already been registered')
  ) {
    return 'An account with this email address already exists. Please log in instead.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please verify your email address before logging in. Check your inbox for the verification link.';
  }
  if (lower.includes('password should be at least')) {
    return 'Password must be at least 8 characters long.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  return message;
}

export async function signUp(params: {
  fullName: string;
  email: string;
  password: string;
}): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: NOT_CONFIGURED_ERROR };
  }
  const client = getSupabaseClient();
  if (!client) {
    return { success: false, error: NOT_CONFIGURED_ERROR };
  }

  const trimmedName = params.fullName.trim();
  const trimmedEmail = params.email.trim();

  try {
    const { data, error } = await client.auth.signUp({
      email: trimmedEmail,
      password: params.password,
      options: {
        data: {
          full_name: trimmedName,
        },
        emailRedirectTo:
          typeof window !== 'undefined' ? window.location.origin : undefined,
      },
    });

    if (error) {
      return { success: false, error: mapAuthError(error.message) };
    }

    // Supabase returns a user with empty identities array when email already exists
    // and email enumeration protection is enabled.
    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      return {
        success: false,
        error:
          'An account with this email address already exists. Please log in instead.',
      };
    }

    const requiresEmailVerification = Boolean(data.user && !data.session);
    return {
      success: true,
      user: data.user,
      session: data.session,
      requiresEmailVerification,
    };
  } catch {
    return {
      success: false,
      error: 'Unable to reach authentication service. Please check your connection.',
    };
  }
}

export async function signIn(params: {
  email: string;
  password: string;
}): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: NOT_CONFIGURED_ERROR };
  }
  const client = getSupabaseClient();
  if (!client) {
    return { success: false, error: NOT_CONFIGURED_ERROR };
  }

  try {
    const { data, error } = await client.auth.signInWithPassword({
      email: params.email.trim(),
      password: params.password,
    });

    if (error) {
      return { success: false, error: mapAuthError(error.message) };
    }

    return {
      success: true,
      user: data.user,
      session: data.session,
    };
  } catch {
    return {
      success: false,
      error: 'Unable to reach authentication service. Please check your connection.',
    };
  }
}

export async function signOut(): Promise<{ success: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) {
    return { success: true };
  }

  try {
    const { error } = await client.auth.signOut();
    if (error) {
      return { success: false, error: mapAuthError(error.message) };
    }
    return { success: true };
  } catch {
    return {
      success: false,
      error: 'Failed to log out. Please try again.',
    };
  }
}

export async function sendPasswordResetEmail(
  email: string
): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: NOT_CONFIGURED_ERROR };
  }
  const client = getSupabaseClient();
  if (!client) {
    return { success: false, error: NOT_CONFIGURED_ERROR };
  }

  try {
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo:
        typeof window !== 'undefined' ? window.location.origin : undefined,
    });

    if (error) {
      return { success: false, error: mapAuthError(error.message) };
    }

    return { success: true };
  } catch {
    return {
      success: false,
      error: 'Unable to send password reset email. Please check your connection.',
    };
  }
}

export async function updatePassword(
  newPassword: string
): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: NOT_CONFIGURED_ERROR };
  }
  const client = getSupabaseClient();
  if (!client) {
    return { success: false, error: NOT_CONFIGURED_ERROR };
  }

  try {
    const { data, error } = await client.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      return { success: false, error: mapAuthError(error.message) };
    }

    return { success: true, user: data.user };
  } catch {
    return {
      success: false,
      error: 'Unable to update password. Please try again.',
    };
  }
}

export async function getCurrentSession(): Promise<Session | null> {
  const client = getSupabaseClient();
  if (!client) {
    return null;
  }
  try {
    const { data } = await client.auth.getSession();
    return data.session ?? null;
  } catch {
    return null;
  }
}

export function subscribeToAuthChanges(
  callback: (event: AuthChangeEvent, session: Session | null) => void
): () => void {
  const client = getSupabaseClient();
  if (!client) {
    return () => {};
  }

  const {
    data: { subscription },
  } = client.auth.onAuthStateChange(callback);

  return () => subscription.unsubscribe();
}
