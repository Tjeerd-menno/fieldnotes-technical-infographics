import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { chromium } from '@playwright/test';

const exec = promisify(execFile);
const script = resolve('scripts/review-processes.mjs');
const probe = JSON.parse(await readFile('examples/read-temperature.json', 'utf8'));

test('PR review uses the merge base, discovers process blobs, and opens both figures offline', async t => {
  const scratch = resolve('test-results');
  await mkdir(scratch, { recursive: true });
  const temp = await mkdtemp(join(scratch, 'process-review-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const cwd = join(temp, 'repo');
  await mkdir(cwd);
  const git = (...args) => exec('git', args, { cwd });
  const put = (name, value) => writeFile(join(cwd, name), JSON.stringify(value, null, 2));
  const commit = async message => {
    await git('add', '-A');
    await git('-c', 'user.name=Review Test', '-c', 'user.email=test@example.invalid',
      '-c', 'commit.gpgSign=false', 'commit', '-qm', message);
  };
  await git('init', '-q', '-b', 'base');
  const oldName = 'old probe.json', newName = 'new probe.json';
  await put(oldName, probe);
  await writeFile(join(cwd, 'removed.json'), JSON.stringify({ kind: 'process', id: 'retired',
    title: 'Archive an instrument', description: 'Take the old instrument out of service.',
    steps: [{ label: 'Archive', caption: 'Keep its calibration record.' }] }));
  await commit('common ancestor');
  await git('branch', 'proposal');
  await put(oldName, { ...probe, title: 'Unrelated target branch change' });
  await commit('base advanced');
  await git('switch', '-q', 'proposal');
  await rename(join(cwd, oldName), join(cwd, newName));
  const revised = structuredClone(probe);
  revised.steps[1].caption = 'Record the quality flag before storing the sample.';
  await put(newName, revised);
  await rm(join(cwd, 'removed.json'));
  await put('added.json', { ...probe, title: 'A new process', description: 'Inspect the probe.',
    steps: [{ label: 'Inspect', caption: 'Check the instrument label.' }] }); // Same ID in another file.
  await put('settings.json', { enabled: true });
  await commit('change processes');
  // The working tree must never supply the after image.
  await put(newName, { ...probe, title: 'Uncommitted content' });
  const report = join(temp, 'review');
  await exec(process.execPath, [script, 'base', 'proposal', report], { cwd });
  const summary = await readFile(join(report, 'summary.md'), 'utf8');
  assert.match(summary, /Renamed · old probe\.json → new probe\.json/);
  assert.match(summary, /\*\*Edited\*\*.*Check the reading/);
  assert.match(summary, /Deleted · removed\.json/);
  assert.match(summary, /Added · added\.json/);
  assert.doesNotMatch(summary, /settings\.json|Figure updated|Unrelated target/);

  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ offline: true });
  await page.goto(pathToFileURL(join(report, 'fieldnotes-previews.html')).href);
  assert.equal(await page.locator('article').count(), 3);
  const pair = page.locator('article').filter({ has: page.getByRole('heading', { name: /Renamed/ }) }).getByRole('img');
  assert.equal(await pair.count(), 2);
  for (const [i, caption] of [probe.steps[1].caption, revised.steps[1].caption].entries()) {
    const svg = await pair.nth(i).evaluate(async img => {
      await img.decode();
      if (img.naturalWidth <= 0) throw new Error('Empty preview');
      return new TextDecoder().decode(Uint8Array.fromBase64(img.src.split(',')[1]));
    });
    assert.ok(svg.includes(caption));
    assert.ok(!svg.includes('Uncommitted content'));
  }
  assert.equal(await page.locator('article img').count(), 4);

  await git('restore', newName);
  await writeFile(join(cwd, newName), '{');
  await writeFile(join(cwd, 'broken.process.json'), '{');
  await commit('invalid sources');
  const broken = join(temp, 'broken');
  await assert.rejects(exec(process.execPath, [script, 'HEAD^', 'HEAD', broken], { cwd }), { code: 1 });
  const errors = await readFile(join(broken, 'summary.md'), 'utf8');
  assert.match(errors, /broken\.process\.json/);
  assert.match(errors, /new probe\.json/);
  assert.match(errors, /After is invalid/);
  await page.goto(pathToFileURL(join(broken, 'fieldnotes-previews.html')).href);
  assert.equal(await page.getByRole('img').count(), 1);
  await put(newName, revised);
  await rm(join(cwd, 'broken.process.json'));
  await commit('repair sources');
  await exec(process.execPath, [script, 'HEAD^', 'HEAD', join(temp, 'fixed')], { cwd });
  await put('settings.json', { enabled: false });
  await commit('unrelated JSON');
  const quiet = join(temp, 'quiet');
  await exec(process.execPath, [script, 'HEAD^', 'HEAD', quiet], { cwd });
  assert.deepEqual(await readdir(quiet), ['summary.md']);
  assert.match(await readFile(join(quiet, 'summary.md'), 'utf8'), /No process JSON changes/);
});
