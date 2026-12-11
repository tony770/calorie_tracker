import { expect, Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';

/**
 * Signs the page's browser context in through the test-only login (test profile only), as a new
 * user unless a Google subject is given. Stands in for "Sign in with Google" in end-to-end tests.
 */
export async function signIn(page: Page, name = 'Test User', subject = `e2e-${randomUUID()}`) {
  const response = await page.request.post('/api/test-login', {
    data: { subject, email: `${subject}@example.test`, name },
  });
  if (!response.ok()) {
    throw new Error(`Test login failed: ${response.status()} (is the app running with the test profile?)`);
  }
}

/**
 * Completes the onboarding screen with metric defaults, as a new user does on first sign-in, and
 * waits until the app shell shows. For tests that are not about onboarding itself.
 */
export async function onboard(page: Page) {
  await page.goto('/');
  await page.getByTestId('weight').fill('80');
  await page.getByTestId('height-cm').fill('180');
  await page.getByTestId('calorie-goal').fill('2200');
  await page.getByTestId('start').click();
  await expect(page.getByTestId('tab-profile')).toBeVisible();
}
