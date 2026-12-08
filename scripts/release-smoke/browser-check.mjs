import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { PDFDocument } from 'pdf-lib';
import { chromium } from 'playwright-chromium';
import { preview } from 'vite';

const pdf = await PDFDocument.load(await readFile('smoke-deck.pdf'));
assert.equal(pdf.getPageCount(), 3, 'PDF has three pages');

const server = await preview({
  configFile: false,
  preview: { host: '127.0.0.1', port: 4347 }
});
let browser;
try {
  const [url] = server.resolvedUrls.local;
  assert.equal((await fetch(url)).status, 200);
  browser = await chromium.launch();
  const page = await browser.newPage();
  page.setDefaultTimeout(10_000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  await page.goto(url);
  await page.getByRole('heading', { name: 'From draft to public guide', exact: true }).waitFor();
  await page.keyboard.press('ArrowRight');
  await page.getByRole('heading', { name: 'Publishing workflow', exact: true }).waitFor();

  const figure = page.getByRole('img', { name: 'Publishing workflow diagram', exact: true });
  await figure.waitFor();
  const shown = label => figure.getByText(label, { exact: true }).evaluateAll(nodes => nodes.some(node => {
    for (let part = node; part; part = part.parentElement) {
      const style = getComputedStyle(part);
      if (part.getAttribute('aria-hidden') === 'true' || style.display === 'none' ||
          style.visibility === 'hidden' || Number(style.opacity) < 0.99) return false;
      if (part.matches('svg[data-notebook]')) return true;
    }
    return false;
  }));
  async function checkStages(expected) {
    let actual;
    for (let attempt = 0; attempt < 40; attempt++) {
      actual = await Promise.all(['Draft', 'Review', 'Publish'].map(shown));
      if (actual.every((value, i) => value === expected[i])) return;
      await delay(50);
    }
    assert.deepEqual(actual, expected);
  }

  await checkStages([true, false, false]);
  await page.keyboard.press('ArrowRight');
  await checkStages([true, true, false]);
  await page.keyboard.press('ArrowRight');
  await checkStages([true, true, true]);
  await page.keyboard.press('ArrowLeft');
  await checkStages([true, true, false]);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.getByRole('heading', { name: 'Release checklist', exact: true }).waitFor();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(new URL('#/2', url).href);
  await figure.waitFor();
  await checkStages([true, false, false]);
  await page.keyboard.press('ArrowRight');
  await checkStages([true, true, false]);
  assert.deepEqual(errors, []);
  console.log('SLIDEV_OK: HTTP 200, three slides, two reveals and rewind, reduced motion, no page errors, three-page PDF.');
} finally {
  await browser?.close();
  server.httpServer.closeAllConnections();
  await new Promise(resolve => server.httpServer.close(resolve));
}
