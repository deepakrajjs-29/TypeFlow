import { expect, test } from '@playwright/test';

const MOCK_SUPABASE_URL = 'https://mock-supabase.local';

test.describe('TypeFlow Authenticated End-to-End Journey', () => {
  test('enforces login, persists session on refresh, runs 15s intro & local typing test, and logs out', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    let supabaseCallsDuringTypingTest = 0;
    let introInsertPayload: Record<string, unknown> | null = null;
    let inTypingTest = false;

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    const mockUser = {
      id: 'user-e2e-1',
      aud: 'authenticated',
      role: 'authenticated',
      email: 'deepak@example.com',
      user_metadata: { full_name: 'Deepak' },
      identities: [{ id: 'id-1' }],
    };

    await page.route(`${MOCK_SUPABASE_URL}/**`, async (route) => {
      const req = route.request();
      const url = req.url();
      const method = req.method();

      if (inTypingTest) {
        supabaseCallsDuringTypingTest += 1;
      }

      if (url.includes('/auth/v1/token') && method === 'POST') {
        const body = req.postDataJSON() as { email?: string; password?: string };
        if (body.password === 'WrongPass123') {
          return route.fulfill({
            status: 400,
            contentType: 'application/json',
            body: JSON.stringify({
              error: 'invalid_grant',
              error_description: 'Invalid login credentials',
            }),
          });
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            access_token: 'mock-access-token',
            token_type: 'bearer',
            expires_in: 3600,
            refresh_token: 'mock-refresh-token',
            user: mockUser,
          }),
        });
      }

      if (url.includes('/auth/v1/user') && method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(mockUser),
        });
      }

      if (url.includes('/auth/v1/logout') && method === 'POST') {
        return route.fulfill({ status: 204, body: '' });
      }

      if (url.includes('/rest/v1/profiles') && method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'user-e2e-1',
            full_name: 'Deepak',
            email: 'deepak@example.com',
          }),
        });
      }

      if (url.includes('/rest/v1/typing_sessions') && method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([]),
        });
      }

      if (url.includes('/rest/v1/user_preferences') && method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(null),
        });
      }

      if (url.includes('/rest/v1/intro_typing_sessions') && method === 'POST') {
        introInsertPayload = req.postDataJSON() as Record<string, unknown>;
        return route.fulfill({ status: 201, body: '' });
      }

      return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });

    await page.goto('/');

    // 1. Auth screen + large avatar check + no guest mode
    await expect(
      page.getByRole('heading', { name: 'Welcome to TypeFlow' })
    ).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Log In' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Sign Up' })).toBeVisible();

    const avatarImg = page.locator('img[src="/images/avatar.png"]');
    await expect(avatarImg).toBeVisible();
    const avatarBox = await avatarImg.boundingBox();
    expect(avatarBox).not.toBeNull();
    expect(avatarBox!.height).toBeGreaterThanOrEqual(180);

    // Invalid credentials check
    await page.getByLabel('Email Address').fill('deepak@example.com');
    await page.getByLabel('Password', { exact: true }).fill('WrongPass123');
    await page.getByRole('button', { name: 'Log In' }).click();
    await expect(
      page.getByText(/invalid email address or password/i)
    ).toBeVisible();

    // Valid login
    await page.getByLabel('Password', { exact: true }).fill('ValidPass123');
    await page.getByRole('button', { name: 'Log In' }).click();

    // 2. 15-second free typing intro
    await expect(
      page.getByRole('heading', { name: 'Share Your Thoughts' })
    ).toBeVisible();
    await expect(
      page.getByText(
        'You have 15 seconds! Write anything that comes to your mind. Just share your thoughts!'
      )
    ).toBeVisible();
    await expect(page.getByTestId('intro-timer')).toHaveText('15s');

    // Session persistence across page reload
    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'Share Your Thoughts' })
    ).toBeVisible();
    await expect(page.getByTestId('header-username')).toHaveText('Deepak');

    const consentCheckbox = page.getByRole('checkbox', {
      name: /save my 15-second introduction text and typing statistics/i,
    });
    await expect(consentCheckbox).toBeVisible();
    await expect(consentCheckbox).toBeChecked();

    const introInput = page.getByLabel('Free typing area for 15 seconds');
    await introInput.fill('I am Deepakraj, I am from Coimbatore.');
    await expect(page.getByTestId('intro-char-count')).toHaveText('37');

    // Wait for 15s intro timer to auto-complete
    await expect(
      page.getByRole('heading', { name: 'Warm-up Complete' })
    ).toBeVisible({ timeout: 20000 });

    expect(introInsertPayload).not.toBeNull();
    expect(introInsertPayload!.typed_text).toBe(
      'I am Deepakraj, I am from Coimbatore.'
    );
    expect(introInsertPayload!.character_count).toBe(37);

    // 3. Intro summary -> Continue to Typing Test
    await page
      .getByRole('button', { name: /continue to typing test/i })
      .click();

    // 4. Duration selection + Category + Difficulty + Preferences
    await expect(
      page.getByRole('heading', { name: 'Choose your test duration' })
    ).toBeVisible();
    await page.getByLabel('Passage Category').selectOption('Technology');
    await page.getByRole('button', { name: 'Hard' }).click();
    await page.getByRole('button', { name: /typing & keyboard preferences/i }).click();
    await page.getByLabel('Cursor Style').selectOption('block');
    await page.getByRole('button', { name: /30 Seconds/i }).click();
    await page.getByRole('button', { name: /start test/i }).click();

    // 5. Typing test screen (must make ZERO Supabase calls)
    inTypingTest = true;
    await expect(page.getByTestId('live-timer')).toHaveText('0:30');
    const firstPassageText = await page
      .getByTestId('passage-display')
      .innerText();
    expect(firstPassageText.length).toBeGreaterThan(100);

    const testInput = page.getByLabel('Typing test input');
    await testInput.focus();
    await page.keyboard.type(firstPassageText.slice(0, 10));
    await expect(page.getByTestId('live-correct')).toHaveText('10');

    // Restart test and verify a different passage is selected
    await page.getByRole('button', { name: /restart test/i }).click();
    await expect(page.getByTestId('passage-display')).not.toHaveText(
      firstPassageText
    );
    inTypingTest = false;
    expect(supabaseCallsDuringTypingTest).toBe(0);

    // 6. Open History & Analytics view
    await page.getByRole('button', { name: 'History and Analytics' }).click();
    await expect(
      page.getByRole('heading', { name: 'Analytics & Typing History' })
    ).toBeVisible();

    // 7. Logout redirects to Auth screen
    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(
      page.getByRole('heading', { name: 'Welcome to TypeFlow' })
    ).toBeVisible();

    const unexpectedErrors = consoleErrors.filter(
      (msg) => !msg.includes('status of 400 (Bad Request)')
    );
    expect(unexpectedErrors).toEqual([]);
  });

  test('is responsive on mobile viewport without horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');

    await expect(
      page.getByRole('heading', { name: 'Welcome to TypeFlow' })
    ).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    expect(hasHorizontalOverflow).toBe(false);
  });
});
