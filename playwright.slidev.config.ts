import { defineConfig, devices } from '@playwright/test';

const repo = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? 'fieldnotes-technical-infographics';
const site = process.env.FIELDNOTES_SITE_URL ?? `https://tjeerd-menno.github.io/${repo}/`;
const deckPath = new URL('slides/', site).pathname;
const deck = `http://127.0.0.1:4178${deckPath}`;
const published = process.env.FIELDNOTES_SLIDEV_URL;

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.slidev.ts',
  outputDir: './test-results/slidev',
  use: { ...devices['Desktop Chrome'], baseURL: published ?? deck, trace: 'retain-on-failure' },
  webServer: published ? undefined : {
    command: 'node scripts/serve-gallery.mjs',
    env: { FIELDNOTES_SITE_URL: site, HOST: '127.0.0.1', PORT: '4178' },
    url: deck
  }
});
