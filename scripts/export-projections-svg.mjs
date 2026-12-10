import { chromium, expect } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [input, output, ...rest] = process.argv.slice(2);
if (!input || !output || rest.length || !/\.html$/i.test(input) || !/\.svg$/i.test(output)) {
  throw new Error('Usage: npm run export:projections-svg -- <comparison.html> <figure.svg>');
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' });
  await page.goto(pathToFileURL(resolve(input)).href);
  const frame = page.frameLocator('iframe[data-revealed="true"]').first();
  await frame.getByRole('button', { name: 'Export SVG', exact: true }).click({ timeout: 15_000 });
  const field = frame.getByRole('textbox', { name: 'SVG source', exact: true });
  await expect(field).toHaveValue(/^<svg\b/u);
  const svg = await field.inputValue();
  if (!svg.includes('aria-describedby=') || !svg.includes('data:font/woff2')) {
    throw new Error('The custom Fieldnotes renderer did not produce a complete SVG.');
  }
  await writeFile(resolve(output), svg, { encoding: 'utf8', flag: 'wx' });
  console.log(`Wrote ${resolve(output)}`);
} finally {
  await browser.close();
}
