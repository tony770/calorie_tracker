import { Page } from '@playwright/test';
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
