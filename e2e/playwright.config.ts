import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.E2E_PORT ?? 8080);
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${port}`;

export default defineConfig({
  testDir: './tests',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'mobile-chrome', use: { ...devices['Pixel 7'] } }],
  // Seam 4 runs against the real packaged app (build it first: see README).
  // Database settings come from SPRING_DATASOURCE_* env vars.
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `java -jar ../backend/target/calorie-tracker-0.0.1-SNAPSHOT.jar --server.port=${port}`,
        url: `${baseURL}/api/status`,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
        stdout: 'pipe',
      },
});
