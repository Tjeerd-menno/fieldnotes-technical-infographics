import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.{ts,mjs}',
  forbidOnly: Boolean(process.env.CI),
  use: { ...devices['Desktop Chrome'], acceptDownloads: true, trace: 'retain-on-failure' },
  reporter: 'list'
});
