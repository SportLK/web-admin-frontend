import { defineConfig } from '@playwright/test';

/**
 * Runs against a built admin site and a backend that uses a disposable
 * database. See "Tests" in README.md for how to start both.
 */
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  workers: 3,
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3201',
    actionTimeout: 10_000,
    trace: 'retain-on-failure',
    // e.g. msedge or chrome, to use an installed browser instead of Playwright's own.
    channel: process.env.E2E_BROWSER_CHANNEL || undefined,
  },
  projects: [
    { name: 'admin', testMatch: 'admin.spec.ts' },
    // Signs the shared admin account in and out, which ends the session used above.
    { name: 'session', testMatch: 'session.spec.ts', dependencies: ['admin'] },
  ],
});
