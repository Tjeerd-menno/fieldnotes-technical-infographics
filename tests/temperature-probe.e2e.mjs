import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { chromium, expect } from '@playwright/test';
import serveStatic from 'serve-static';

const run = promisify(execFile);
const starter = resolve('examples/slidev');
const source = resolve('examples/read-temperature.json');
const generate = resolve('scripts/temperature-probe.mjs');
const slidev = join(starter, 'node_modules/@slidev/cli/bin/slidev.mjs');
const files = ['README.md', 'slides.md', 'figure.svg'];
const read = (file) => readFile(file, 'utf8').then(text => text.replaceAll('\r\n', '\n'));

test('one caption edit updates the manual, artwork and click-through slide', async t => {
  const temp = join(starter, 'exports');
  await mkdir(temp, { recursive: true });
  const project = await mkdtemp(join(temp, 'probe-'));
  t.after(() => rm(project, { recursive: true, force: true }));
  const input = join(project, 'source.json');
  const spec = JSON.parse(await read(source));
  await writeFile(input, JSON.stringify(spec));
  await run(process.execPath, [generate, input, project]);
  const original = {};
  for (const name of files) {
    original[name] = await read(join(project, name));
    assert.ok(original[name] === await read(join(starter, 'temperature-probe', name)), `Regenerate ${name} with npm run example:probe`);
  }

  const edited = Math.min(1, spec.steps.length - 1);
  const addition = ' Review this flag before storage.';
  spec.steps[edited].caption += addition;
  await writeFile(input, JSON.stringify(spec));
  await run(process.execPath, [generate, input, project]);
  for (const name of ['README.md', 'slides.md']) {
    const updated = await read(join(project, name));
    assert.ok(updated.includes(addition));
    assert.equal(updated.replace(addition, ''), original[name], `Only the edited caption changes in ${name}`);
  }

  const dist = join(project, 'dist');
  await run(process.execPath, [slidev, 'build', join(project, 'slides.md'), '--out', dist], { cwd: starter });
  const serve = serveStatic(dist);
  const server = createServer((req, res) => serve(req, res, () => { res.writeHead(404).end(); }));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const slideImage = page.locator('.slidev-page-1 img:visible');
  const frames = [];
  for (const [i, step] of spec.steps.entries()) {
    if (i) await page.keyboard.press('ArrowRight');
    await expect(slideImage).toHaveAttribute('alt', `${spec.title}. Step ${i + 1}. ${step.label}. ${step.caption}`);
    await slideImage.evaluate(img => img.decode());
    frames.push(await slideImage.screenshot());
    if (i) assert.ok(!frames[i].equals(frames[i - 1]), `Step ${i + 1} reveals new artwork`);
  }
  if (frames.length > 1) {
    await page.keyboard.press('ArrowLeft');
    await expect(slideImage).toHaveAttribute('src', new RegExp(`#step-${frames.length - 1}$`));
    assert.ok((await slideImage.screenshot()).equals(frames.at(-2)), 'Rewind restores the preceding frame');
    await page.getByRole('button', { name: 'Go to next slide' }).click();
    await expect(slideImage).toHaveAttribute('src', new RegExp(`#step-${frames.length}$`));
  }

  const figureUrl = await slideImage.evaluate(img => img.src.split('#')[0]);
  await page.goto(figureUrl);
  await expect(page.locator('desc')).toContainText(spec.steps[edited].caption);
  for (const [i, step] of spec.steps.entries()) {
    const row = page.locator(`#step-${i + 1}`);
    await expect(row).toBeVisible();
    assert.equal((await row.locator('text').last().locator('tspan').allTextContents()).join(' '), step.caption);
  }
  for (let stage = 1; stage <= spec.steps.length; stage++) {
    await page.goto(`${figureUrl}#step-${stage}`);
    await expect(page.locator('[data-reveal-step]:visible')).toHaveCount(stage);
    await expect(page.locator(`#step-${stage}`)).toBeVisible();
  }
});
