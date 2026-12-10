import { test, expect, type Download, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const galleryUrl = pathToFileURL(resolve('dist/index.html')).href;
const projectionsUrl = pathToFileURL(resolve('dist/projections/index.html')).href;

const study = (page: Page) => page.locator('[data-story]');
const nextDownload = async (page: Page, format: string): Promise<Download> => {
  const next = page.waitForEvent('download');
  await study(page).getByRole('button', { name: `${format} ↓` }).click();
  return next;
};

test('offline gallery, nine studies, keyboard navigation and a persisted theme', async ({ page }) => {
  const errors: string[] = [];
  const network: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (/^https?:/.test(request.url())) network.push(request.url());
  });
  await page.context().setOffline(true);
  await page.goto(galleryUrl);
  await expect(page.getByRole('heading', { name: /Fieldnotes for how systems work/ })).toBeVisible();
  const index = page.getByRole('navigation', { name: 'Field study index' });
  await expect(index.getByRole('button')).toHaveCount(9);
  for (const button of await index.getByRole('button').all()) {
    await button.focus();
    await button.press('Enter');
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(study(page)).toHaveAttribute('data-story', (await button.getAttribute('data-study-id'))!);
  }
  await index.locator('[data-study-id="encoding-chart"]').click();
  await study(page).getByText('Read the figure').click();
  await expect(study(page).getByText('JSON is the baseline', { exact: false })).toBeVisible();
  await page.getByLabel('Theme', { exact: true }).selectOption('night');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
  await page.reload();
  await expect(page.getByLabel('Theme', { exact: true })).toHaveValue('night');
  await page.getByLabel('Theme', { exact: true }).selectOption('dusk');
  await expect(page.locator('[data-notebook] > rect').first()).toHaveAttribute('fill', '#1c1f2e');
  await expect(page.locator('[data-notebook] pattern circle').first()).toBeAttached();
  await page.getByLabel('Theme', { exact: true }).selectOption('drafting');
  await expect(page.locator('[data-notebook] pattern').first()).toHaveAttribute('width', '32');
  await page.getByLabel('Theme', { exact: true }).selectOption('circuit');
  await expect(page.locator('[data-notebook] > rect').first()).toHaveAttribute('fill', '#141414');
  await page.locator('[data-study-id="cache-aside"]').click();
  await expect(study(page).locator('[data-diagram-icon="streamline-ultimate-color:database-1"] svg').first())
    .toHaveAttribute('stroke', 'currentColor');
  await expect(study(page).getByText('Ultimate Colors icons by Streamline')).toHaveCount(0);
  await page.getByLabel('Theme', { exact: true }).selectOption('night');
  expect(await page.evaluate(async () => {
    await document.fonts.ready;
    return document.fonts.check('700 26px Caveat') && document.fonts.check('26px Newsreader');
  })).toBe(true);
  expect(errors).toEqual([]);
  expect(network).toEqual([]);
});

test('deployment comparison keeps the existing branch and exports the added branch from the before step', async ({ page }) => {
  await page.goto(projectionsUrl);
  await page.locator('[data-study-id="fieldnotes-deploy"]').click();
  const card = study(page);
  const figure = card.getByRole('region', { name: /deployment workflow illustration/ });
  const azure = figure.getByText('Azure Static Web Apps', { exact: true });
  await card.getByRole('button', { name: 'Play story' }).click();
  await expect(azure.locator('xpath=../..')).toHaveAttribute('aria-hidden', 'true');
  await expect(figure.getByText('GitHub Pages', { exact: true })).toBeVisible();
  await expect(azure.locator('xpath=../..')).not.toHaveAttribute('aria-hidden', 'true');
  await card.getByRole('button', { name: 'Step 1', exact: true }).click();
  const download = await nextDownload(page, 'SVG');
  const svg = await readFile((await download.path())!, 'utf8');
  expect(download.suggestedFilename()).toBe('fieldnotes-deploy.svg');
  expect(svg).toContain('Azure Static Web Apps');
  expect(svg).toContain('GitHub Pages');
  expect(svg).toContain('23fcb97 to 6c81f73');
});

test('CLI import studies replay offline and export the complete graph from the before step', async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(projectionsUrl);
  const examples = [
    { id: 'cli-introduction', module: 'fieldnotes.mjs', import: 'fieldnotes.mjs imports process-diff.mjs', baseline: 0, imports: 5 },
    { id: 'cli-custom-themes', module: 'theme-input.mjs', import: 'fieldnotes.mjs imports theme-input.mjs', baseline: 5, imports: 6 }
  ];
  for (const example of examples) {
    await page.locator(`[data-study-id="${example.id}"]`).click();
    const card = study(page);
    const figure = card.getByRole('region', { name: / illustration$/ });
    await card.getByRole('button', { name: 'Play story' }).click();
    await expect(figure.locator('[data-cli-module]').locator('xpath=..').and(figure.locator('g:not([aria-hidden])')))
      .toHaveCount(example.baseline);
    await expect(card.getByRole('button', { name: 'Step 2', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(figure.locator('[data-cli-import]')).toHaveCount(example.imports);

    await card.getByRole('button', { name: 'Step 1', exact: true }).click();
    const download = await nextDownload(page, 'SVG');
    const svg = await readFile((await download.path())!, 'utf8');
    expect(download.suggestedFilename()).toBe(`${example.id}.svg`);
    expect(svg).toContain(example.module);
    expect(svg).toContain(example.import);
    expect(svg).toContain('data:font/woff2');
    expect(svg.match(/data-cli-import=/g)).toHaveLength(example.imports);
  }
});

test('manual steps and timed playback reveal only the current sequence', async ({ page }) => {
  await page.goto(galleryUrl);
  const card = study(page);
  const frame = card.getByRole('region', { name: 'Event sourcing illustration' });
  await card.getByRole('button', { name: 'Step 1', exact: true }).click();
  await expect(card.locator('.step-caption')).toHaveText('A command expresses intent.');
  await expect(frame.getByText('OrderPaid')).toHaveCSS('fill', 'rgb(36, 43, 36)');
  await expect(frame.getByText('OrderPaid').locator('xpath=../..')).toHaveAttribute('aria-hidden', 'true');
  await card.getByRole('button', { name: 'Show all' }).click();
  await expect(card.getByRole('button', { name: 'Step 4', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await card.getByRole('button', { name: 'Play story' }).click();
  await expect(card.getByRole('button', { name: 'Step 1', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(card.getByRole('button', { name: 'Step 2', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await card.getByRole('button', { name: 'Pause' }).click();
  await expect(card.getByRole('button', { name: 'Play story' })).toBeEnabled();
});

test('scrolling to both endpoints updates the story', async ({ page }) => {
  await page.goto(galleryUrl);
  const section = page.locator('.scroll-story');

  async function scrollAt(fraction: number) {
    await section.evaluate((element, value) => {
      const box = element.getBoundingClientRect();
      scrollTo({ top: scrollY + box.top + value * (box.height - innerHeight), behavior: 'instant' });
    }, fraction);
  }

  await scrollAt(0);
  await expect(section.getByText('Step 1 / 4')).toBeVisible();
  await scrollAt(1);
  await expect(section.getByText('Step 4 / 4')).toBeVisible();
});

test('CLI theme drill-down follows scrolling and downloads the entire comparison offline', async ({ page }, testInfo) => {
  const cliThemePatch = JSON.parse(await readFile('examples/cli-custom-themes.patch.json', 'utf8'));
  await page.context().setOffline(true);
  await page.goto(projectionsUrl);
  await page.locator('[data-study-id="cli-custom-themes"]').click();
  await study(page).getByRole('link', { name: 'Explore the CLI theme change' }).click();
  const drill = page.locator('#cli-theme-drill-down');
  const graph = drill.getByRole('button', { name: 'Full graph' });
  const dependency = drill.getByRole('button', { name: 'New import' });
  const diff = drill.getByRole('button', { name: 'Code diff' });
  await expect(graph).toHaveAttribute('aria-current', 'step');
  await expect(drill.getByRole('region', { name: 'Full CLI import graph' }).locator('[data-cli-module]')).toHaveCount(6);

  const pendingDownload = page.waitForEvent('download');
  await drill.getByRole('button', { name: 'Export SVG' }).click();
  const download = await pendingDownload;
  expect(download.suggestedFilename()).toBe('cli-theme-drill-down.svg');
  const svgPath = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(svgPath);
  const svg = await readFile(svgPath, 'utf8');
  const content = await page.evaluate(markup => {
    const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
    return {
      error: doc.querySelector('parsererror')?.textContent,
      modules: doc.querySelectorAll('[data-cli-module]').length,
      focus: doc.querySelector('[data-theme-import-detail]') !== null,
      patch: [...doc.querySelectorAll('[data-patch-line]')].map(line => line.textContent).join('\n') + '\n'
    };
  }, svg);
  expect(content).toEqual({ error: undefined, modules: 6, focus: true, patch: cliThemePatch });
  expect(svg).toContain('data:font/woff2');

  await drill.locator('#cli-drill-step-1').evaluate(section => {
    const toolbar = section.parentElement!.querySelector('.cli-drill-toolbar')!;
    scrollBy({ top: section.getBoundingClientRect().top - toolbar.clientHeight - 10, behavior: 'instant' });
  });
  await expect(dependency).toHaveAttribute('aria-current', 'step');
  await expect(drill.getByRole('region', { name: 'Added CLI import' })).toBeInViewport();

  await diff.click();
  await expect(diff).toHaveAttribute('aria-current', 'step');
  const code = drill.locator('pre code');
  await expect(code).toBeInViewport();
  expect(await code.textContent()).toBe(cliThemePatch);
  await graph.click();
  await expect(graph).toHaveAttribute('aria-current', 'step');
  await expect(drill.getByRole('region', { name: 'Full CLI import graph' })).toBeInViewport();
});

test('CLI drill-down step buttons work with a narrow viewport and reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(`${projectionsUrl}#cli-theme-drill-down`);
  const drill = page.locator('#cli-theme-drill-down');
  const diff = drill.getByRole('button', { name: 'Code diff' });
  await diff.focus();
  await diff.press('Enter');
  await expect(diff).toBeFocused();
  await expect(diff).toHaveAttribute('aria-current', 'step');
  await expect(drill.locator('pre')).toBeInViewport();
  expect(await drill.locator('pre').evaluate(pre => pre.scrollWidth > pre.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const dependency = drill.getByRole('button', { name: 'New import' });
  await dependency.click();
  await expect(dependency).toHaveAttribute('aria-current', 'step');
  await expect(drill.getByRole('region', { name: 'Added CLI import' })).toBeInViewport();
});

test('the dedicated Projections page opens from the gallery and provides its guide offline', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => {
    if (/^https?:/.test(request.url())) requests.push(request.url());
  });
  await page.context().setOffline(true);
  await page.goto(galleryUrl);
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await navigation.getByRole('link', { name: 'GitHub Projections' }).click();
  await expect(page).toHaveURL(projectionsUrl);
  await expect(page.getByRole('heading', { name: 'GitHub Projections', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'GitHub Next Projections project' }))
    .toHaveAttribute('href', 'https://github.com/githubnext/projections');
  await expect(page.getByRole('navigation', { name: 'Field study index' }).getByRole('button')).toHaveCount(3);
  await page.getByRole('link', { name: 'Run Projections locally' }).click();
  await expect(page).toHaveURL(`${projectionsUrl}#projections-guide`);
  await expect(page.getByRole('heading', { name: 'Projections guide' })).toBeInViewport();
  await expect(page.getByLabel('Replay the custom CLI themes comparison')).toContainText('bookmark:cli-custom-themes');
  await expect(page.getByLabel('Open the Fieldnotes export launcher')).toContainText('npm run view:projections');
  await page.getByRole('link', { name: 'Use Projections with a coding agent' }).click();
  await expect(page).toHaveURL(`${projectionsUrl}#projections-agent-guide`);
  const agentGuide = page.getByRole('article', { name: 'Use Projections with a coding agent' });
  await expect(agentGuide.locator('blockquote')).toHaveCount(3);
  await expect(agentGuide.locator('blockquote').last()).toContainText('https://github.com/githubnext/projections/blob/main/SETUP.md');
  await navigation.getByRole('link', { name: 'Field studies' }).click();
  await expect(page).toHaveURL(`${galleryUrl}#gallery`);
  expect(requests).toEqual([]);
});

test('mobile panning and reduced-motion manual steps', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(galleryUrl);
  await expect(page.getByText('Static view', { exact: true })).toBeVisible();
  await expect(study(page).getByRole('button', { name: 'Play story' })).toBeDisabled();
  await study(page).getByRole('button', { name: 'Step 2', exact: true }).click();
  await expect(study(page).locator('.step-caption')).toContainText('checks business invariants');
  const metrics = await page.evaluate(() => {
    const frame = document.querySelector('.figure-frame')!;
    return { page: document.documentElement.scrollWidth, frame: frame.clientWidth, content: frame.scrollWidth };
  });
  expect(metrics.page).toBeLessThanOrEqual(390);
  expect(metrics.content).toBeGreaterThan(metrics.frame);
});

test('static downloads are complete during playback and remain readable offline', async ({ page }) => {
  await page.goto(galleryUrl);
  await study(page).getByRole('button', { name: 'Step 1', exact: true }).click();

  const svgDownload = await nextDownload(page, 'SVG');
  expect(svgDownload.suggestedFilename()).toBe('event-sourcing.svg');
  const svg = await readFile(await svgDownload.path(), 'utf8');
  expect(svg).toContain('OrderPaid');
  expect(svg).toContain('Read model');
  expect(svg).toContain('data:font/woff2');
  expect(svg).not.toContain('aria-hidden="true" style=');
  expect(await page.evaluate(markup => {
    const node = new DOMParser().parseFromString(markup, 'image/svg+xml');
    const root = node.documentElement;
    return {
      valid: root.localName === 'svg' && !node.querySelector('parsererror'),
      title: root.querySelector('title')?.textContent,
      description: Boolean(root.querySelector('desc')?.textContent),
      text: Boolean(root.querySelector('text'))
    };
  }, svg)).toEqual({ valid: true, title: 'Event sourcing', description: true, text: true });

  const png = await readFile(await (await nextDownload(page, 'PNG')).path());
  expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1920, 1040]);

  const html = await readFile(await (await nextDownload(page, 'HTML')).path(), 'utf8');
  const document = await page.context().newPage();
  await document.setContent(html);
  await expect(document).toHaveTitle('Event sourcing');
  await expect(document.getByRole('img', { name: 'Event sourcing' })).toBeVisible();
});

test('illustrated comparison reveals the status path and exports both flows at any step', async ({ page }) => {
  await page.goto(galleryUrl);
  await page.locator('[data-study-id="request-delivery"]').click();
  const plate = study(page).locator('.figure-frame');
  const statusPath = plate.getByText('GET status', { exact: true });

  await study(page).getByRole('button', { name: 'Step 2', exact: true }).click();
  await expect(study(page).locator('.step-caption')).toContainText('202 Accepted');
  expect(await statusPath.evaluate(element => Boolean(element.closest('[aria-hidden="true"]')))).toBe(true);

  const download = await nextDownload(page, 'SVG');
  expect(download.suggestedFilename()).toBe('request-delivery.svg');
  const svg = await readFile(await download.path(), 'utf8');
  expect(svg).toContain('200 OK + PDF');
  expect(svg).toContain('202 Accepted');
  expect(svg).toContain('GET status');

  await study(page).getByRole('button', { name: 'Step 4', exact: true }).click();
  await expect(study(page).locator('.step-caption')).toContainText('checks the status URL');
  expect(await statusPath.evaluate(element => Boolean(element.closest('[aria-hidden="true"]')))).toBe(false);
});

test('illustrated process renders mixed icon packs and exports all stages offline', async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(galleryUrl);
  await page.locator('[data-study-id="observation-alert"]').click();
  const card = study(page);
  const frame = card.getByRole('region', { name: 'From reading to alert illustration' });
  const bell = frame.locator('[data-diagram-icon="streamline-ultimate-color:alarm-bell-ring"]');
  await card.getByRole('button', { name: 'Step 4', exact: true }).click();
  await expect(frame.locator('[data-diagram-icon="fieldlab:gauge"] svg path').first()).toBeVisible();
  expect(await bell.evaluate(element => element.parentElement?.getAttribute('aria-hidden'))).toBe('true');

  const download = await nextDownload(page, 'SVG');
  expect(download.suggestedFilename()).toBe('observation-alert.svg');
  const svg = await readFile(await download.path(), 'utf8');
  expect(svg.match(/data-diagram-icon="streamline-ultimate-color:/g)).toHaveLength(4);
  expect(svg).toContain('data-diagram-icon="fieldlab:gauge"');
  expect(svg).toContain('fill="#ffef5e"');
  expect(svg).toContain('Ultimate Colors icons by Streamline');
  expect(svg).toContain('https://creativecommons.org/licenses/by/4.0/');

  const html = await readFile(await (await nextDownload(page, 'HTML')).path(), 'utf8');
  const document = await page.context().newPage();
  await document.setContent(html);
  const gaugeWidth = await document.locator('[data-diagram-icon="fieldlab:gauge"] svg').evaluate(node => {
    const svg = node as SVGSVGElement;
    return svg.getScreenCTM()!.a / svg.ownerSVGElement!.getScreenCTM()!.a * svg.viewBox.baseVal.width;
  });
  expect(gaugeWidth).toBeCloseTo(68);
  await document.close();

  await card.getByRole('button', { name: 'Show all' }).click();
  expect(await bell.evaluate(element => element.parentElement?.getAttribute('aria-hidden'))).not.toBe('true');
});

test('new icon studies animate information and export complete static figures', async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(galleryUrl);
  await page.locator('[data-study-id="cache-aside"]').click();
  const card = study(page);
  const frame = card.locator('.figure-frame');
  await card.getByRole('button', { name: 'Step 3', exact: true }).click();
  await expect(card.locator('.step-caption')).toContainText('asks the data store');
  await expect(frame.locator('[data-diagram-icon="memory:slots"]')).toBeVisible();
  await expect(frame.locator('[data-route-packet]')).toHaveCSS('cx', '802px');

  const cacheSvg = await readFile(await (await nextDownload(page, 'SVG')).path(), 'utf8');
  expect(cacheSvg).toContain('Fill cache for the next read');
  expect(cacheSvg).toContain('data-diagram-icon="memory:slots"');
  expect(cacheSvg).not.toContain('data-route-packet');

  await page.locator('[data-study-id="snapshot-recovery"]').click();
  await card.getByRole('button', { name: 'Step 2', exact: true }).click();
  const window = frame.locator('[data-snapshot-window]');
  await expect(window).toHaveCSS('width', '0px');
  await card.getByRole('button', { name: 'Step 3', exact: true }).click();
  await expect(window).toHaveCSS('width', '476px');
  await expect(frame.getByText('Batch A restored', { exact: true }).locator('..')).toHaveAttribute('aria-hidden', 'true');

  const recoverySvg = await readFile(await (await nextDownload(page, 'SVG')).path(), 'utf8');
  expect(recoverySvg).toContain('Batch A restored');
  expect(recoverySvg).toContain('Batch B beyond the snapshot');
  expect(recoverySvg).not.toContain('data-snapshot-window');
});

test('authoring guides open directly and link to a reduced-motion study offline', async ({ page }) => {
  await page.context().setOffline(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${galleryUrl}#guide-icons`);
  await expect(page.getByRole('heading', { name: 'Use an icon pack' })).toBeInViewport();
  const index = page.getByRole('navigation', { name: 'Authoring guide contents' });
  await index.getByRole('link', { name: 'Agent skill prompts' }).click();
  await expect(page).toHaveURL(/#guide-agent-prompts$/);
  const prompts = page.getByRole('article', { name: 'Agent skill prompts' });
  await expect(prompts.locator('blockquote')).toHaveCount(5);
  await expect(prompts.locator('blockquote').first()).toContainText('Use the Fieldnotes technical-infographics skill.');
  await expect(prompts.getByRole('heading', { name: 'Create a Slidev presentation' })).toBeVisible();
  await index.getByRole('link', { name: 'Present with Slidev' }).click();
  await expect(page).toHaveURL(/#guide-slidev$/);
  await expect(page.getByRole('link', { name: 'Open the annotated example deck' })).toHaveAttribute('href', /\/slides\/$/);
  const slidevGuide = page.getByRole('article', { name: 'Present with Slidev' });
  await slidevGuide.getByRole('link', { name: 'Run Codex with Windows MXC' }).click();
  await expect(page).toHaveURL(/#guide-windows-mxc$/);
  const mxcGuide = page.getByRole('article', { name: 'Run Codex with Windows MXC' });
  await expect(mxcGuide.getByRole('region', { name: 'Start sandboxed Codex with MXC' }))
    .toHaveText('codex -c windows.sandbox=mxc --sandbox workspace-write');
  await expect(mxcGuide.getByRole('region', { name: 'Exact MXC verification command' }))
    .toHaveText('codex -c windows.sandbox=mxc -a never exec --ephemeral --skip-git-repo-check -s workspace-write --color never --json -');
  await expect(mxcGuide).toContainText('zero page errors');
  await index.getByRole('link', { name: 'Animate a story' }).click();
  await expect(page).toHaveURL(/#guide-motion$/);
  await expect(page.getByRole('region', { name: 'Play, pause, and step through a story' })).toContainText('usePlayback');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await page.getByRole('link', { name: 'Try the Snapshot recovery timeline' }).click();
  await expect(page).toHaveURL(/#gallery$/);
  const card = study(page);
  await expect(card).toHaveAttribute('data-story', 'snapshot-recovery');
  await expect(card.getByRole('button', { name: 'Play story' })).toBeDisabled();
  await expect(card.locator('[data-snapshot-window]')).toHaveCount(0);
  await card.getByRole('button', { name: 'Step 2', exact: true }).click();
  await expect(card.locator('.step-caption')).toContainText('09:15 snapshot');
});
