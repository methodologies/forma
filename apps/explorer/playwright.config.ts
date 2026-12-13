// Browser tests use the current design snapshots prepared by tests/browser/setup.ts.
// Build the client first with `pnpm --filter @forma/explorer build`.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  globalSetup: './tests/browser/setup.ts',
  testDir: 'tests/browser',
  testMatch: '**/*.spec.ts',
  outputDir: 'test-results',
  reporter: 'list',
  fullyParallel: true,
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } } }],
});
