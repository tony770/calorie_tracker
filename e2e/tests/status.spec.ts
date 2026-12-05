import { expect, test } from '@playwright/test';
import { onboard, signIn } from './test-login';

test('the app shell shows the status message from Postgres', async ({ page }) => {
  await signIn(page);
  await onboard(page);

  await expect(page.getByTestId('status-message')).toHaveText(
    'Calorie tracker is up and connected to Postgres',
  );
});
