import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as clientModule from './client';
import {
  sendPasswordResetEmail,
  signIn,
  signOut,
  signUp,
  updatePassword,
} from './authService';

describe('authService', () => {
  const mockAuth = {
    signUp: vi.fn(),
    signInWithPassword: vi.fn(),
    signOut: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    updateUser: vi.fn(),
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(clientModule, 'isSupabaseConfigured').mockReturnValue(true);
    vi.spyOn(clientModule, 'getSupabaseClient').mockReturnValue({
      auth: mockAuth,
    } as never);
    Object.values(mockAuth).forEach((fn) => fn.mockReset());
  });

  it('handles successful Sign Up with immediate session', async () => {
    mockAuth.signUp.mockResolvedValue({
      data: {
        user: { id: 'u-1', identities: [{ id: 'id-1' }] },
        session: { access_token: 'tok' },
      },
      error: null,
    });

    const res = await signUp({
      fullName: 'Deepak',
      email: 'deepak@example.com',
      password: 'Password123',
    });

    expect(res.success).toBe(true);
    expect(res.requiresEmailVerification).toBe(false);
    expect(mockAuth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'deepak@example.com',
        password: 'Password123',
        options: expect.objectContaining({
          data: { full_name: 'Deepak' },
        }),
      })
    );
  });

  it('detects email verification required when session is null', async () => {
    mockAuth.signUp.mockResolvedValue({
      data: {
        user: { id: 'u-1', identities: [{ id: 'id-1' }] },
        session: null,
      },
      error: null,
    });

    const res = await signUp({
      fullName: 'Deepak',
      email: 'deepak@example.com',
      password: 'Password123',
    });

    expect(res.success).toBe(true);
    expect(res.requiresEmailVerification).toBe(true);
  });

  it('handles duplicate email on Sign Up (empty identities)', async () => {
    mockAuth.signUp.mockResolvedValue({
      data: {
        user: { id: 'u-1', identities: [] },
        session: null,
      },
      error: null,
    });

    const res = await signUp({
      fullName: 'Deepak',
      email: 'dup@example.com',
      password: 'Password123',
    });

    expect(res.success).toBe(false);
    expect(res.error).toMatch(/already exists/i);
  });

  it('handles invalid credentials on Login', async () => {
    mockAuth.signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: 'Invalid login credentials' },
    });

    const res = await signIn({
      email: 'wrong@example.com',
      password: 'badpassword',
    });

    expect(res.success).toBe(false);
    expect(res.error).toMatch(/invalid email address or password/i);
  });

  it('sends password reset email and updates password', async () => {
    mockAuth.resetPasswordForEmail.mockResolvedValue({ error: null });
    const resetRes = await sendPasswordResetEmail('deepak@example.com');
    expect(resetRes.success).toBe(true);

    mockAuth.updateUser.mockResolvedValue({
      data: { user: { id: 'u-1' } },
      error: null,
    });
    const updateRes = await updatePassword('NewPassword123');
    expect(updateRes.success).toBe(true);
  });

  it('signs out cleanly', async () => {
    mockAuth.signOut.mockResolvedValue({ error: null });
    const res = await signOut();
    expect(res.success).toBe(true);
  });
});
