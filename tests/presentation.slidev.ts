import { expect, test } from '@playwright/test';

test('advances, rewinds, and reloads a Slidev figure', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('./');
  await expect(page.getByRole('heading', { name: /The request has a second life/ })).toBeVisible();
  await page.keyboard.press('ArrowRight');

  const figure = page.getByRole('img', { name: 'The request and the job take different paths' });
  const worker = figure.getByText('Record outcome', { exact: true }).locator('..');
  const polling = figure.getByText('GET status', { exact: true }).locator('..');
  await expect(worker).toHaveAttribute('aria-hidden', 'true');
  await expect(polling).toHaveAttribute('aria-hidden', 'true');

  await page.keyboard.press('ArrowRight');
  await expect(worker).toHaveCSS('opacity', '1');
  await expect(polling).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('.slidev-page-2 .figure-caption:visible')).toContainText('worker picks up');

  await page.keyboard.press('ArrowRight');
  await expect(polling).toHaveCSS('opacity', '1');
  await expect(page.locator('.slidev-page-2 .figure-caption:visible')).toContainText('client polls');
  await page.reload();
  await expect(polling).toHaveCSS('opacity', '1');

  await page.keyboard.press('ArrowLeft');
  await expect(polling).toHaveCSS('opacity', '0');
  await expect(worker).toHaveCSS('opacity', '1');
  await page.goto('./#/presenter/2');
  await expect(page.getByText(/Start with the immediate response/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('keeps reveals available in reduced motion and serves the PDF handout', async ({ page, request }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#/2');
  const figure = page.getByRole('img', { name: 'The request and the job take different paths' });
  const worker = figure.getByText('Record outcome', { exact: true }).locator('..');
  await expect(worker).toHaveCSS('opacity', '0');
  await page.keyboard.press('ArrowRight');
  await expect(worker).toHaveCSS('opacity', '1');

  const pdf = await request.get('./fieldnotes-async-requests.pdf');
  expect(pdf.ok()).toBe(true);
  expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-');
});
