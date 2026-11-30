import { expect, test } from '@playwright/test';

test('the app shell shows the status message from Postgres', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByTestId('status-message')).toHaveText(
    'Calorie tracker is up and connected to Postgres',
  );
});
