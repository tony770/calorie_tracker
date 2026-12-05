import { expect, test } from '@playwright/test';
import { onboard, signIn } from './test-login';

test('a visitor without a session sees the sign-in screen', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByTestId('sign-in-with-google')).toHaveAttribute(
    'href',
    '/oauth2/authorization/google',
  );
});

test('a signed-in user stays signed in across reloads, then signs out', async ({ page }) => {
  await signIn(page, 'Alice');
  await onboard(page);
  await expect(page.getByTestId('signed-in-as')).toHaveText('Signed in as Alice');

  await page.reload();
  await expect(page.getByTestId('signed-in-as')).toHaveText('Signed in as Alice');

  await page.getByTestId('sign-out').click();
  await expect(page.getByTestId('sign-in-with-google')).toBeVisible();

  await page.reload();
  await expect(page.getByTestId('sign-in-with-google')).toBeVisible();
});
