import { expect, test } from '@playwright/test';
import { signIn } from './test-login';

test('the app shell shows the status message from Postgres', async ({ page }) => {
  await signIn(page);
  await page.goto('/');

  await expect(page.getByTestId('status-message')).toHaveText(
    'Calorie tracker is up and connected to Postgres',
  );
});
