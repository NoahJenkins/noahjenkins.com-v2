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

  // Chromium runs every test. The others run only tests whose result can depend on
  // the engine (@engines) or on a phone (@phone). See test/README.md.
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
      grep: /@engines/,
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
      grep: /@engines/,
    },
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
      grep: /@phone/,
    },
    {
      name: 'Mobile Safari',
      use: { ...devices['iPhone 12'] },
      grep: /@phone/,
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