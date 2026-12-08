import { expect, test } from '@playwright/test';

/** Ticket 05: the design-system playground exists only in dev builds; the packaged app is production. */
test('the dev-only playground is not reachable in the production app', async ({ page }) => {
  await page.goto('/playground');

  // The normal app starts instead: a visitor sees sign-in, and no playground.
  await expect(page.getByTestId('sign-in-with-google')).toBeVisible();
  await expect(page.getByTestId('playground')).toHaveCount(0);
});
