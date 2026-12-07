import { chromium } from '@playwright/test';
import { access, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const gallery = resolve('dist/index.html');
const output = resolve('exports');
await access(gallery);

const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 2,
    offline: true,
    reducedMotion: 'reduce',
    acceptDownloads: true
  });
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
      const article = page.locator('[data-story]');
      for (const format of ['SVG', 'HTML', 'PNG']) {
        const [download] = await Promise.all([
          page.waitForEvent('download'),
          article.getByRole('button', { name: `${format} ↓` }).click()
        ]);
        await download.saveAs(resolve(folder, download.suggestedFilename()));
      }
      await article.locator('.figure-frame svg').screenshot({ path: resolve(folder, `${id}-browser.png`) });
      count += 4;
    }
  }
  console.log(`Exported ${count} files to ${output}`);
} finally {
  await browser.close();
}
