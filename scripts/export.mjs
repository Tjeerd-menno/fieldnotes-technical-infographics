import { chromium } from '@playwright/test';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const galleries = ['dist/index.html', 'dist/projections/index.html'].map(path => resolve(path));
const output = resolve('exports');
await Promise.all(galleries.map(path => access(path)));
const exporter = await readFile(resolve('lib/export.js'));
const exporterUrl = `data:text/javascript;base64,${exporter.toString('base64')}`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 2,
    offline: true,
    reducedMotion: 'reduce'
  });
  let count = 0;
  for (const gallery of galleries) count += await exportStudies(page, gallery);
  console.log(`Exported ${count} files to ${output}`);
} finally {
  await browser.close();
}

async function exportStudies(page, gallery) {
  await page.goto(pathToFileURL(gallery).href);
  await page.evaluate(() => document.fonts.ready);

  const theme = page.getByLabel('Theme', { exact: true });
  const palettes = await theme.locator('option').evaluateAll(options => options.map(option => option.value));
  const studies = await page.locator('[data-study-id]').all();
  if (!palettes.length || !studies.length) throw new Error('Gallery has no studies or paper themes');

  let count = 0;
  for (const palette of palettes) {
    await theme.selectOption(palette);
    const folder = resolve(output, palette);
    await mkdir(folder, { recursive: true });

    for (const study of studies) {
      await study.click();
      const id = await study.getAttribute('data-study-id');
      const article = page.locator(`[data-story="${id}"]`);
      try {
        const files = await article.locator('[data-static-export] > svg').evaluate(async (svg, url) => {
          const { createGraphicBlob } = await import(url);
          const title = svg.querySelector('title').textContent;
          return Promise.all(['svg', 'html', 'png'].map(async format => {
            const blob = await createGraphicBlob(svg, title, format);
            const bytes = new Uint8Array(await blob.arrayBuffer());
            return { format, base64: bytes.toBase64() };
          }));
        }, exporterUrl);
        await Promise.all(files.map(({ format, base64 }) =>
          writeFile(resolve(folder, `${id}.${format}`), Buffer.from(base64, 'base64'))
        ));
      } catch (error) {
        throw new Error(`Failed to export ${palette}/${id}`, { cause: error });
      }
      await article.locator('.figure-frame > svg').screenshot({ path: resolve(folder, `${id}-browser.png`) });
      count += 4;
    }
  }
  return count;
}
