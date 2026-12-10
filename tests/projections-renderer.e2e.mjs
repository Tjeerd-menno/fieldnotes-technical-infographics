import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium, expect } from '@playwright/test';

const cli = process.env.FIELDNOTES_PROJECTIONS_CLI || 'projections';
const liveViewer = process.env.FIELDNOTES_PROJECTIONS_VIEWER_URL;

test('the Fieldnotes module graph replays the CLI theme import and exports the whole comparison', async () => {
  const cache = resolve('node_modules/.cache');
  await mkdir(cache, { recursive: true });
  const output = await mkdtemp(resolve(cache, 'fieldnotes-module-graph-'));
  const path = resolve(output, 'cli-themes.html');
  execFileSync(cli, ['compare', '277da79^..277da79', '-p', 'fieldnotes-cli-imports', '--definition-revision', 'working-tree',
    '--trust', '--html', path], { stdio: 'pipe', windowsHide: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ offline: true });
    await page.goto(pathToFileURL(path).href);
    const frame = page.frameLocator('iframe[data-revealed="true"]').first();
    const figure = frame.getByRole('region', { name: 'Module import figure' });
    const themeModule = figure.locator('[data-entity-id="bin/theme-input.mjs"]');
    const themeImport = figure.locator('[data-entity-id="bin/fieldnotes.mjs imports bin/theme-input.mjs"]');
    await expect(themeModule).toHaveAttribute('data-change', 'added', { timeout: 15_000 });
    await expect(themeImport).toHaveAttribute('data-change', 'added');
    await page.getByRole('radio', { name: 'Animated' }).click();
    await page.getByRole('slider', { name: 'Transition' }).press('Home');
    await expect(themeModule).toHaveCount(0);
    await frame.getByRole('button', { name: 'Export SVG', exact: true }).click();
    const source = frame.getByRole('textbox', { name: 'SVG source', exact: true });
    await expect(source).toHaveValue(/^<svg\b/u);
    assert.match(await source.inputValue(), /fieldnotes\.mjs imports theme-input\.mjs \(added\)/u);
    await frame.getByRole('button', { name: 'Close export', exact: true }).click();
    await page.getByRole('button', { name: 'Play forward', exact: true }).click();
    await expect(themeModule).toBeVisible({ timeout: 10_000 });
  } finally {
    await browser.close();
  }
});

test('the live viewer downloads the complete SVG from the Before step', { skip: !liveViewer }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ acceptDownloads: true });
    const response = await page.goto(liveViewer);
    assert.match(response.headers()['content-security-policy'], /frame-src/u);
    const exportButton = page.getByRole('button', { name: 'Export SVG', exact: true });
    await expect(exportButton).toBeVisible({ timeout: 90_000 });
    await page.getByRole('radio', { name: 'Animated' }).click();
    await page.getByRole('slider', { name: 'Transition' }).press('Home');

    const frame = page.locator('iframe.ph-frame[data-revealed="true"]').first();
    await expect(frame).toHaveAttribute('sandbox', 'allow-scripts');
    await expect(frame.contentFrame().locator('.fieldnotes-plate [data-entity-id="job:deploy-azure"]')).toHaveCount(0);
    await expect(frame.contentFrame().getByRole('button', { name: 'Export SVG', exact: true })).toHaveCount(0);
    await exportButton.focus();
    const received = page.waitForEvent('download');
    await page.keyboard.press('Enter');
    const download = await received;
    assert.equal(download.suggestedFilename(), 'fieldnotes-workflow.svg');
    const svg = await readFile(await download.path(), 'utf8');
    assert.match(svg, /deploy-azure waits for verify \(added\)/u);
    assert.match(svg, /data:font\/woff2/u);
    await expect(exportButton).toBeFocused();

    const validation = await page.evaluate(async svg => {
      const { validatedSvg } = await import(new URL('./fieldnotes-svg-host.js', location.href).href);
      const wrap = inner => `<svg xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
      return {
        valid: Boolean(validatedSvg(svg)),
        invalid: [wrap('<script/>'), wrap('<rect onload=""/>'), wrap('<rect fill="url(https://example.test/paint)"/>'),
          wrap('<style>@import "https://example.test/font.css";</style>'), '<?other instruction?>' + wrap('')]
          .every(markup => validatedSvg(markup) === undefined)
      };
    }, svg);
    assert.deepEqual(validation, { valid: true, invalid: true });
  } finally {
    await browser.close();
  }
});

test('the Projections viewer replays workflow changes and exports the complete Fieldnotes SVG', async () => {
  const cache = resolve('node_modules/.cache');
  await mkdir(cache, { recursive: true });
  const output = await mkdtemp(resolve(cache, 'projections-renderer-'));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ offline: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    async function compare(range, filename) {
      const path = resolve(output, `${filename}.html`);
      execFileSync(cli, ['compare', range, '-p', 'fieldnotes-deploy', '--definition-revision', 'working-tree',
        '--no-cache', '--trust', '--html', path], { stdio: 'pipe', windowsHide: true });
      await page.goto(pathToFileURL(path).href);
      const frame = page.frameLocator('iframe[data-revealed="true"]').first();
      await expect(frame.getByRole('region', { name: 'Workflow figure' })).toBeVisible({ timeout: 15_000 });
      return { frame, path };
    }

    const added = await compare('6c81f73^..6c81f73', 'added');
    const figure = added.frame.getByRole('region', { name: 'Workflow figure' });
    const azure = figure.locator('[data-entity-id="job:deploy-azure"]');
    const dependency = figure.locator('[data-entity-id="precedes:job%3Averify:job%3Adeploy-azure"]');
    await expect(azure).toHaveAttribute('data-change', 'added');
    await expect(dependency).toHaveAttribute('data-change', 'added');
    await page.getByRole('radio', { name: 'Animated' }).click();
    const timeline = page.getByRole('slider', { name: 'Transition' });
    await timeline.press('Home');
    await expect(azure).toHaveCount(0);
    await expect(figure.locator('[data-entity-id="job:deploy"]')).toBeVisible();
    await added.frame.getByRole('button', { name: 'Export SVG', exact: true }).click();
    const source = added.frame.getByRole('textbox', { name: 'SVG source', exact: true });
    await expect(source).toHaveValue(/^<svg\b/u);
    const svg = await source.inputValue();
    assert.match(svg, /deploy-azure waits for verify \(added\)/u);
    assert.match(svg, /data:font\/woff2/u);
    assert.equal(await source.evaluate(node => node.selectionEnd), svg.length);
    await added.frame.getByRole('button', { name: 'Close export', exact: true }).click();
    await page.getByRole('button', { name: 'Play forward', exact: true }).click();
    await expect(azure).toBeVisible({ timeout: 10_000 });
    await expect(dependency).toBeVisible({ timeout: 10_000 });
    await timeline.press('Home');
    await expect(azure).toHaveCount(0);

    const removed = await compare('6c81f73..6c81f73^', 'removed');
    const removedAzure = removed.frame.getByRole('region', { name: 'Workflow figure' })
      .locator('[data-entity-id="job:deploy-azure"]');
    await expect(removedAzure).toHaveAttribute('data-change', 'removed');

    const modified = await compare('3d4bc63^..3d4bc63', 'modified');
    await expect(modified.frame.getByRole('region', { name: 'Workflow figure' })
      .locator('[data-entity-id="job:verify"]')).toHaveAttribute('data-change', 'modified');
    await modified.frame.getByText('Changed fields', { exact: true }).click();
    await expect(modified.frame.locator('details[open]')).toBeVisible();

    const file = resolve(output, 'added.svg');
    execFileSync(process.execPath, ['scripts/export-projections-svg.mjs', added.path, file], { stdio: 'pipe', windowsHide: true });
    assert.match(await readFile(file, 'utf8'), /deploy-azure waits for verify \(added\)/u);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
