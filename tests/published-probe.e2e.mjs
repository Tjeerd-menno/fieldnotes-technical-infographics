import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { chromium, expect } from '@playwright/test';
import { createGalleryServer } from '../scripts/serve-gallery.mjs';

const probe = JSON.parse(await readFile(new URL('../examples/read-temperature.json', import.meta.url), 'utf8'));

test('the published manual and click-through slide show the same probe reading', async t => {
  let site = process.env.FIELDNOTES_PROBE_LIVE_URL;
  if (site) {
    site = new URL(site);
    if (!site.pathname.endsWith('/')) site.pathname += '/';
  }
  if (!site) {
    const repo = process.env.GITHUB_REPOSITORY?.split('/').pop() ?? 'fieldnotes-technical-infographics';
    const base = process.env.FIELDNOTES_SITE_URL ? new URL(process.env.FIELDNOTES_SITE_URL).pathname : '/' + repo + '/';
    const server = createGalleryServer({ base, directory: process.env.FIELDNOTES_READINESS_DIR });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
    site = 'http://127.0.0.1:' + server.address().port + base;
  }

  const manual = new URL('examples/slidev/temperature-probe/README.md', site);
  const response = await fetch(manual, { signal: AbortSignal.timeout(15_000) });
  assert.equal(response.status, 200, manual.href);
  const markdown = await response.text();
  const [first, reading] = probe.steps;
  assert.ok(markdown.includes('2. **' + reading.label + '** — ' + reading.caption));
  const image = markdown.match(/^!\[[^\]]+\]\(([^)]+)\)$/m);
  assert.ok(image, 'The manual embeds its figure');

  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  const figure = await page.goto(new URL(image[1], manual).href);
  assert.equal(figure.status(), 200, figure.url());
  const row = page.locator('#step-2');
  await expect(row.getByText(reading.label, { exact: true })).toBeVisible();
  assert.equal((await row.locator('text').last().locator('tspan').allTextContents()).join(' '), reading.caption);
  const artwork = await figure.body();

  const deck = await page.goto(new URL('slides/temperature-probe/', site).href);
  assert.equal(deck.status(), 200, deck.url());
  const frame = page.locator('.slidev-page-1 img:visible');
  for (const [i, step] of [first, reading].entries()) {
    if (i) await page.getByRole('button', { name: 'Go to next slide' }).click();
    await expect(frame).toHaveAttribute('alt', probe.title + '. Step ' + (i + 1) + '. ' + step.label + '. ' + step.caption);
    await expect(frame).toHaveAttribute('src', new RegExp('#step-' + (i + 1) + '$'));
    await frame.evaluate(img => img.decode());
  }
  const stage = await page.goto(await frame.evaluate(img => img.src));
  assert.equal(stage.status(), 200);
  assert.ok((await stage.body()).equals(artwork), 'Slide uses the published manual artwork');
  await expect(row.getByText(reading.label, { exact: true })).toBeVisible();
  await expect(page.locator('[data-reveal-step]:visible')).toHaveCount(2);
});
