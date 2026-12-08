import { defineConfig, devices } from '@playwright/test';

const repo = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? 'fieldnotes-technical-infographics';
const base = `/${repo}/slides/`;
const deck = `http://127.0.0.1:4178${base}`;
const published = process.env.FIELDNOTES_SLIDEV_URL;

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.slidev.ts',
  outputDir: './test-results/slidev',
  use: { ...devices['Desktop Chrome'], baseURL: published ?? deck, trace: 'retain-on-failure' },
  webServer: published ? undefined : {
    command: `npm exec vite -- preview examples/slidev --base ${base} --outDir ../../dist/slides --host 127.0.0.1 --port 4178 --strictPort`,
    url: deck
  }
});
