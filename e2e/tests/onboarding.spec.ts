import { expect, test } from '@playwright/test';
import { signIn } from './test-login';

// The device's zone, which onboarding should detect and offer as the default.
test.use({ timezoneId: 'America/New_York' });

test('a new user onboards in imperial, then edits their profile', async ({ page }) => {
  await signIn(page, 'Alice');
  await page.goto('/');

  // First sign-in: the onboarding screen, with the device's time zone already chosen.
  await expect(page.getByTestId('onboarding')).toBeVisible();
  await expect(page.getByTestId('time-zone')).toHaveValue('America/New_York');

  await page.getByTestId('units-imperial').check();
  await page.getByTestId('weight').fill('225');
  await page.getByTestId('height-feet').fill('5');
  await page.getByTestId('height-inches').fill('11');
  await page.getByTestId('calorie-goal').fill('2400');
  await page.getByTestId('protein-target').fill('180');
  await page.getByTestId('start').click();

  await expect(page.getByTestId('signed-in-as')).toHaveText('Signed in as Alice');

  // Home: with nothing logged, the whole goal remains.
  await expect(page.getByTestId('home')).toContainText('2,400 of 2,400 remaining');
  await expect(page.getByTestId('stat-eaten')).toContainText('0');
  await expect(page.getByTestId('stat-burned')).toContainText('≈ 0');
  await expect(page.getByTestId('stat-protein')).toContainText('0 / 180 g');

  // A returning user skips onboarding.
  await page.reload();
  await expect(page.getByTestId('signed-in-as')).toBeVisible();
  await expect(page.getByTestId('onboarding')).toHaveCount(0);

  // The profile shows what was entered, in the user's units.
  await page.getByTestId('tab-profile').click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByTestId('height-feet')).toHaveValue('5');
  await expect(page.getByTestId('height-inches')).toHaveValue('11');
  await expect(page.getByTestId('calorie-goal')).toHaveValue('2400');
  await expect(page.getByTestId('protein-target')).toHaveValue('180');
  await expect(page.getByTestId('time-zone')).toHaveValue('America/New_York');

  // Change the goal and clear the protein target.
  await page.getByTestId('calorie-goal').fill('2100');
  await page.getByTestId('protein-target').fill('');
  await page.getByTestId('save').click();
  await expect(page.getByTestId('profile-saved')).toBeVisible();

  // Reloading /profile itself serves the app and shows the saved values.
  await page.reload();
  await expect(page.getByTestId('calorie-goal')).toHaveValue('2100');
  await expect(page.getByTestId('protein-target')).toHaveValue('');
  await expect(page.getByTestId('height-feet')).toHaveValue('5');

  // Home now uses today's new goal, and protein has no target.
  await page.getByTestId('tab-home').click();
  await expect(page.getByTestId('home')).toContainText('2,100 of 2,100 remaining');
  await expect(page.getByTestId('stat-protein')).toContainText('0 g');
  await expect(page.getByTestId('stat-protein')).not.toContainText('/');
});
