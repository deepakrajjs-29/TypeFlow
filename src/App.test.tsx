import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import App from './App';
import * as authService from './services/supabase/authService';
import * as profileService from './services/supabase/profileService';

describe('TypeFlow Auth & Protected Journey', () => {
  let authCallback:
    | ((event: AuthChangeEvent, session: Session | null) => void)
    | null = null;

  beforeEach(() => {
    vi.restoreAllMocks();
    window.sessionStorage.clear();
    authCallback = null;

    vi.spyOn(authService, 'getCurrentSession').mockResolvedValue(null);
    vi.spyOn(authService, 'subscribeToAuthChanges').mockImplementation((cb) => {
      authCallback = cb;
      return () => {};
    });
    vi.spyOn(authService, 'signOut').mockResolvedValue({ success: true });
    vi.spyOn(profileService, 'getOrCreateProfile').mockResolvedValue({
      profile: {
        id: 'user-1',
        full_name: 'Priya',
        email: 'priya@example.com',
      },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('redirects unauthenticated users to Login / Sign Up with no guest mode', async () => {
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Welcome to TypeFlow' })
    ).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Log In' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Sign Up' })).toBeInTheDocument();
    expect(screen.queryByText(/guest/i)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Share Your Thoughts' })
    ).not.toBeInTheDocument();
  });

  it('validates Sign Up password rules and shows email verification state', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'signUp').mockResolvedValue({
      success: true,
      requiresEmailVerification: true,
    });

    render(<App />);
    await screen.findByRole('tab', { name: 'Sign Up' });
    await user.click(screen.getByRole('tab', { name: 'Sign Up' }));

    await user.type(screen.getByLabelText('Full Name'), 'Priya');
    await user.type(screen.getByLabelText('Email Address'), 'priya@example.com');
    await user.type(screen.getByLabelText('Password'), 'short');
    await user.type(screen.getByLabelText('Confirm Password'), 'short');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(
      screen.getByText(/at least 8 characters long/i)
    ).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Password'));
    await user.clear(screen.getByLabelText('Confirm Password'));
    await user.type(screen.getByLabelText('Password'), 'Password123');
    await user.type(screen.getByLabelText('Confirm Password'), 'Different123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Confirm Password'));
    await user.type(screen.getByLabelText('Confirm Password'), 'Password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(
      await screen.findByRole('heading', { name: 'Verify your email address' })
    ).toBeInTheDocument();
  });

  it('shows invalid credentials error and supports password visibility & forgot password', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'signIn').mockResolvedValue({
      success: false,
      error:
        'Invalid email address or password. Please check your credentials and try again.',
    });
    vi.spyOn(authService, 'sendPasswordResetEmail').mockResolvedValue({
      success: true,
    });

    render(<App />);
    await screen.findByLabelText('Email Address');

    const pwInput = screen.getByLabelText('Password');
    expect(pwInput).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(pwInput).toHaveAttribute('type', 'text');

    await user.type(screen.getByLabelText('Email Address'), 'a@b.com');
    await user.type(pwInput, 'wrongpass');
    await user.click(screen.getByRole('button', { name: 'Log In' }));

    expect(
      await screen.findByText(/invalid email address or password/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /forgot password/i }));
    await user.click(
      screen.getByRole('button', { name: /send reset link/i })
    );
    expect(
      await screen.findByText('Password reset email sent')
    ).toBeInTheDocument();
  });

  it('handles PASSWORD_RECOVERY event and updates password', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'updatePassword').mockResolvedValue({
      success: true,
    });

    render(<App />);
    await screen.findByRole('heading', { name: 'Welcome to TypeFlow' });

    act(() => {
      authCallback?.('PASSWORD_RECOVERY', {
        user: { id: 'user-1', email: 'priya@example.com' },
      } as unknown as Session);
    });

    expect(
      await screen.findByRole('heading', { name: 'Set New Password' })
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText('New Password'), 'NewPassword123');
    await user.type(
      screen.getByLabelText('Confirm New Password'),
      'NewPassword123'
    );
    await user.click(screen.getByRole('button', { name: /update password/i }));

    expect(authService.updatePassword).toHaveBeenCalledWith('NewPassword123');
  });

  it('restores authenticated session, completes 15s intro, runs local typing test, and logs out', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    vi.spyOn(authService, 'getCurrentSession').mockResolvedValue({
      user: {
        id: 'user-1',
        email: 'priya@example.com',
        user_metadata: { full_name: 'Priya' },
      },
    } as unknown as Session);

    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Share Your Thoughts' })
    ).toBeInTheDocument();
    expect(screen.getByTestId('header-username')).toHaveTextContent('Priya');
    expect(screen.getByTestId('intro-timer')).toHaveTextContent('15s');
    const consentCheckbox = screen.getByRole('checkbox', {
      name: /save my 15-second introduction text and typing statistics/i,
    });
    expect(consentCheckbox).toBeChecked();

    const introBox = screen.getByLabelText('Free typing area for 15 seconds');
    await user.type(introBox, 'I am Deepakraj, I am from Coimbatore.');
    expect(screen.getByTestId('intro-char-count')).toHaveTextContent('37');

    await act(async () => {
      vi.advanceTimersByTime(15200);
    });

    expect(
      await screen.findByRole('heading', { name: 'Warm-up Complete' })
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /continue to typing test/i })
    );
    await user.selectOptions(
      screen.getByLabelText('Passage Category'),
      'Technology'
    );
    await user.click(screen.getByRole('button', { name: 'Hard' }));
    await user.click(screen.getByRole('button', { name: /30 Seconds/i }));
    await user.click(screen.getByRole('button', { name: /start test/i }));

    expect(screen.getByTestId('live-timer')).toHaveTextContent('0:30');
    expect(screen.getByTestId('passage-display')).toBeInTheDocument();

    // Open History & Analytics lazy view
    await user.click(
      screen.getByRole('button', { name: 'History and Analytics' })
    );
    expect(
      await screen.findByRole('heading', { name: 'Analytics & Typing History' })
    ).toBeInTheDocument();

    // Logout returns to Auth screen
    await user.click(screen.getByRole('button', { name: 'Log out' }));
    expect(
      await screen.findByRole('heading', { name: 'Welcome to TypeFlow' })
    ).toBeInTheDocument();
  });

  it('does not save typed_text when user unticks the default-checked consent checkbox', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const saveSpy = vi.spyOn(
      await import('./services/supabase/introService'),
      'saveIntroSession'
    );

    vi.spyOn(authService, 'getCurrentSession').mockResolvedValue({
      user: {
        id: 'user-1',
        email: 'priya@example.com',
        user_metadata: { full_name: 'Priya' },
      },
    } as unknown as Session);

    render(<App />);
    await screen.findByRole('heading', { name: 'Share Your Thoughts' });

    const checkbox = screen.getByRole('checkbox', {
      name: /save my 15-second introduction text and typing statistics/i,
    });
    expect(checkbox).toBeChecked();
    await user.click(checkbox);
    expect(checkbox).not.toBeChecked();

    await user.type(
      screen.getByLabelText('Free typing area for 15 seconds'),
      'Private intro text'
    );

    await act(async () => {
      vi.advanceTimersByTime(15200);
    });

    expect(
      await screen.findByRole('heading', { name: 'Warm-up Complete' })
    ).toBeInTheDocument();
    expect(saveSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        consentGiven: false,
      })
    );
  });
});
