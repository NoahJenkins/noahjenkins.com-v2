import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './test/ui',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  // Half of the cores. With one worker per core, tests that depend on timing fail now and then.
  workers: '50%',
  reporter: 'html',
  use: {
    // The web server sets SITE_PORT when it starts. See webServer.wait.
    baseURL: `http://localhost:${process.env['SITE_PORT']}`,
    trace: 'on-first-retry',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'Mobile Chrome',  
      use: { ...devices['Pixel 5'] },
      testIgnore: ['**/terminal*.spec.ts'], // Skip terminal tests on mobile
    },
    {
      name: 'Mobile Safari',
      use: { ...devices['iPhone 12'] },
      testIgnore: ['**/terminal*.spec.ts'], // Skip terminal tests on mobile
    },
  ],

  webServer: {
    command: 'pnpm build && pnpm start',
    // Port 0 lets the system choose a free port, so worktrees can test at the same time.
    env: { PORT: '0' },
    wait: { stdout: /Serving http:\/\/localhost:(?<site_port>\d+)/ },
    timeout: 120 * 1000,
  },
});