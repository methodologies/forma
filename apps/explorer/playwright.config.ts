import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/browser',
  testMatch: '**/*.spec.ts',
  outputDir: 'test-results',
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    actionTimeout: 3500,
    viewport: { width: 1280, height: 900 },
    launchOptions: { executablePath: process.env.FORMA_CHROMIUM || undefined },
  },
});
