import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',

  // The widget is a live, third-party site: give it room, but never hang.
  timeout: 60_000,
  expect: { timeout: 15_000 },

  // One retry in CI separates "the network hiccuped" from "the widget is broken".
  // A test that passes only on retry is reported as "flaky", never silently green.
  retries: isCI ? 1 : 0,
  // One test at a time: the site's bot protection blocks bursts of parallel traffic,
  // and four scenarios finish in about half a minute anyway.
  workers: 1,
  forbidOnly: isCI,

  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ...(isCI ? ([['github']] as const) : []),
  ],

  use: {
    // Point the same tests at a staging build with BASE_URL=https://... npm test
    baseURL: process.env.BASE_URL ?? 'https://www.xe.com',

    // Fixed locale and time zone, so results do not depend on the machine running them.
    locale: 'en-US',
    timezoneId: 'UTC',

    // Evidence for "what broke": a step-by-step recording, screenshot and video of every failure.
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
