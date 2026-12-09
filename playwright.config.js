import { defineConfig, devices } from '@playwright/test';
import { config } from 'dotenv';
import { expand } from 'dotenv-expand';

expand(config({ quiet: true, path: ['.env.local', '.env'] }));

const port = process.env.NEXT_PUBLIC_WEBSERVER_PORT;

// Behaviors that only show up in a production build and a real browser: the ones jsdom and
// `next dev` can't reproduce. Run `npm run build` first; the suite starts `next start` itself.
export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.e2e.js',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npx next start -p ${port}`,
    url: `http://localhost:${port}/api/v1/status`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
