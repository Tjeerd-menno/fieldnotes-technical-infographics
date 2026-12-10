import { once } from 'node:events';
import { expect, test } from '@playwright/test';
import { createGalleryServer } from '../scripts/serve-gallery.mjs';

const publicSite = process.env.FIELDNOTES_SITE_URL ?? 'https://tjeerd-menno.github.io/fieldnotes-technical-infographics/';
const base = new URL(publicSite).pathname;
const directory = process.env.FIELDNOTES_READINESS_DIR;
let server;
let origin;
let site;

test.beforeAll(async () => {
  server = createGalleryServer({ base, directory });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = 'http://127.0.0.1:' + server.address().port;
  site = origin + base;
});

test.afterAll(async () => {
  if (server?.listening) await new Promise(resolve => server.close(resolve));
});

test('missing nested paths keep 404 and offer a Markdown recovery link', async ({ request }) => {
  const url = site + 'unlisted/nested-page';
  const response = await request.get(url, { headers: { Accept: 'text/markdown' } });
  expect(response.status()).toBe(404);
  expect(response.headers()).toMatchObject({
    'content-type': 'text/markdown; charset=utf-8',
    vary: 'Accept'
  });
  const body = await response.text();
  expect(body).toMatch(/^# 404 .*?\n\n[^\n]{20,}/);
  const recovery = body.match(/\[Read the Fieldnotes documentation index\]\(([^)]+)\)/)?.[1];
  expect(recovery).toBe(base + 'llms.txt');
  expect((await request.get(new URL(recovery, url).href)).ok()).toBe(true);

  const direct = await request.get(site + '404.md');
  expect(direct.ok()).toBe(true);
  expect(direct.headers()['content-type']).toBe('text/markdown; charset=utf-8');
  expect(await direct.text()).toBe(body);

  const browser = await request.get(url, { headers: { Accept: 'text/html' } });
  expect(browser.status()).toBe(404);
  expect(browser.headers()).toMatchObject({ 'content-type': 'text/html; charset=utf-8', vary: 'Accept' });
  expect(await browser.text()).toContain('href="' + recovery + '"');
  expect(await browser.text()).toContain('<meta name="robots" content="noindex">');
  const fallback = await request.get(site + '404.html');
  expect(fallback.ok()).toBe(true);
  expect(await fallback.text()).toBe(await browser.text());
  expect((await request.get(url, { headers: { Accept: 'application/json' } })).status()).toBe(404);
});

test('the same homepage serves the requested representation and advertises the direct Markdown URL', async ({ request }) => {
  const requested = await request.get(site, { headers: { Accept: 'text/markdown' } });
  expect(requested.status()).toBe(200);
  expect(requested.headers()).toMatchObject({ 'content-type': 'text/markdown; charset=utf-8', vary: 'Accept' });
  expect(requested.headers().link).toContain('<' + base + 'index.md>; rel="alternate"; type="text/markdown"');
  expect(requested.headers().link).toContain('<' + base + 'llms.txt>; rel="describedby"');
  const body = await requested.text();
  expect(body).toMatch(/^# Fieldnotes .*Technical infographics as code/);
  expect(body).toContain('SpecFigure');

  const direct = await request.get(site + 'index.md');
  expect(direct.status()).toBe(200);
  expect(direct.headers()['content-type']).toBe('text/markdown; charset=utf-8');
  expect(await direct.text()).toBe(body);

  const browser = await request.get(site, { headers: { Accept: 'text/html' } });
  expect(browser.status()).toBe(200);
  expect(browser.headers()).toMatchObject({ 'content-type': 'text/html; charset=utf-8', vary: 'Accept' });
  expect(await browser.text()).toContain('<!doctype html>');
  expect(await browser.text()).toContain('rel="alternate" type="text/markdown" href="./index.md"');

  const head = await request.head(site, { headers: { Accept: 'text/markdown' } });
  expect(head.status()).toBe(200);
  expect(head.headers()).toMatchObject({
    'content-type': 'text/markdown; charset=utf-8',
    'content-length': String(Buffer.byteLength(body)),
    vary: 'Accept'
  });
  expect(await head.text()).toBe('');

  const entry = base === '/' ? site : site.slice(0, -1);
  const redirected = await request.get(entry + '?ref=test', { headers: { Accept: 'text/markdown' } });
  expect(redirected.url()).toBe(site + '?ref=test');
  expect(await redirected.text()).toBe(body);
});

test('negotiation honors quality, wildcards, explicit exclusions and unsupported types', async ({ request }) => {
  const variants = [
    ['*/*', 'text/html'],
    ['text/*', 'text/html'],
    ['text/html, text/markdown', 'text/markdown'],
    ['text/html;q=0.9, text/markdown;q=0.4', 'text/html'],
    ['TEXT/MARKDOWN; charset="UTF-8"; q=0.8, text/html;q=0.2', 'text/markdown'],
    ['text/markdown;variant=gfm, text/html;q=0.5', 'text/html'],
    ['text/markdown;variant="other, text/markdown", text/html;q=0.5', 'text/html'],
    ['text/markdown;q=0, */*;q=1', 'text/html'],
    ['text/html;q=0, text/*;q=1', 'text/markdown']
  ];
  for (const [accept, contentType] of variants) {
    const response = await request.get(site, { headers: { Accept: accept } });
    expect(response.status(), accept).toBe(200);
    expect(response.headers()['content-type'], accept).toBe(contentType + '; charset=utf-8');
    expect(response.headers().vary, accept).toBe('Accept');
  }
  for (const accept of ['application/json', 'text/markdown;q=0, text/html;q=0', ';']) {
    const response = await request.get(site, { headers: { Accept: accept } });
    expect(response.status(), accept).toBe(406);
    expect(response.headers().vary, accept).toBe('Accept');
  }
  const method = await request.post(site);
  expect(method.status()).toBe(405);
  expect(method.headers().allow).toBe('GET, HEAD');
});

test('the homepage exposes Fieldnotes identity and trust pages through HTML and the sitemap', async ({ page }) => {
  await page.goto(site);
  await expect(page).toHaveTitle(/Fieldnotes.*Technical infographics.*Tjeerd-menno Douma/);
  await expect(page.getByText('Technical infographics as code', { exact: true })).toBeVisible();
  const schema = JSON.parse(await page.locator('head script[type="application/ld+json"]').textContent());
  expect(schema).toMatchObject({
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Fieldnotes',
    url: publicSite,
    keywords: expect.arrayContaining(['technical infographics']),
    maintainer: { '@type': 'Person', sameAs: 'https://github.com/Tjeerd-menno' }
  });
  expect(schema.description.length).toBeGreaterThan(20);
  await expect(page.locator('meta[name=keywords]')).toHaveAttribute('content', /technical infographics/);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', publicSite);
  await expect(page.locator('link[rel=describedby]')).toHaveAttribute('href', './llms.txt');
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', publicSite);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /Fieldnotes.*Technical infographics/);
  await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', /event sourcing/i);
  const imageUrl = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(imageUrl).toBe(publicSite + 'fieldnotes-preview.png');
  const image = await page.request.get(origin + new URL(imageUrl).pathname);
  expect(image.status()).toBe(200);
  expect(image.headers()['content-type']).toBe('image/png');
  const preview = await image.body();
  expect(preview.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', String(preview.readUInt32BE(16)));
  await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', String(preview.readUInt32BE(20)));
  for (const title of ['About', 'Contact', 'Privacy']) {
    await expect(page.getByRole('contentinfo').getByRole('link', { name: title, exact: true }))
      .toHaveAttribute('href', './' + title.toLowerCase() + '/');
  }

  const sitemap = await page.request.get(site + 'sitemap.xml');
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()['content-type']).toMatch(/^(application|text)\/xml\b/);
  const xml = await page.evaluate(source => {
    const document = new DOMParser().parseFromString(source, 'application/xml');
    return {
      namespace: document.documentElement.namespaceURI,
      urls: [...document.querySelectorAll('urlset > url > loc')].map(entry => entry.textContent)
    };
  }, await sitemap.text());
  expect(xml.namespace).toBe('http://www.sitemaps.org/schemas/sitemap/0.9');
  expect(xml.urls).toEqual(['', 'about/', 'contact/', 'privacy/', 'projections/'].map(path => publicSite + path));

  const robots = await page.request.get(site + 'robots.txt');
  if (base === '/') {
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain('Sitemap: ' + publicSite + 'sitemap.xml');
  } else {
    expect(robots.status()).toBe(404);
  }

  if (directory) {
    await expect(page.locator('script[type="module"][src^="/assets/"]')).toHaveCount(1);
    await expect(page.locator('script:not([src]):not([type="application/ld+json"])')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Play story' })).toBeVisible();
  }
});

test('the gallery and nested pages link to a shared favicon that Chromium can decode', async ({ page }) => {
  for (const path of ['', 'projections/', 'about/']) {
    await page.goto(site + path);
    const icon = await page.locator('link[rel=icon]').evaluate(link => link.href);
    expect(icon).toBe(site + 'favicon.ico');
    const response = await page.request.get(icon);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toMatch(/^image\/(?:vnd\.microsoft\.icon|x-icon)\b/);
    expect((await response.body()).subarray(0, 4)).toEqual(Buffer.from([0, 0, 1, 0]));
    const size = await page.evaluate(async url => {
      const image = new Image();
      image.src = url;
      await image.decode();
      return image.naturalWidth;
    }, icon);
    expect(size).toBeGreaterThanOrEqual(16);
  }
});

test.describe('agent guidance and trust pages without client JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the HTML homepage has a complete, readable introduction without a redirect', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 });
    const response = await page.goto(site);
    expect(response.status()).toBe(200);
    expect(response.request().redirectedFrom()).toBeNull();
    expect(response.headers().location).toBeUndefined();
    await expect(page.locator('meta[http-equiv="refresh" i]')).toHaveCount(0);
    const content = page.locator('#root main');
    await expect(content.getByRole('heading', { level: 1 })).toHaveText('Fieldnotes · Technical infographics as code');
    await expect(content.getByRole('heading', { level: 2 })).toHaveText(['Field studies', 'Author a figure']);
    expect((await content.locator('p').allTextContents()).join(' ').length).toBeGreaterThan(500);
    await expect(content.getByRole('link', { name: 'Read the gallery overview in Markdown' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  });

  test('the Projections page has its own canonical URL and a readable HTML introduction', async ({ page }) => {
    const response = await page.goto(site + 'projections/');
    expect(response.status()).toBe(200);
    await expect(page).toHaveTitle('GitHub Projections · Fieldnotes');
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', publicSite + 'projections/');
    await expect(page.getByRole('heading', { name: 'GitHub Projections', level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: 'GitHub Next Projections project' }))
      .toHaveAttribute('href', 'https://github.com/githubnext/projections');
    await expect(page.getByRole('link', { name: 'Read the Fieldnotes Projections guide on GitHub' })).toBeVisible();
  });

  test('the guide follows the llms.txt structure and provides working internal links', async ({ page }) => {
    await page.goto(site);
    await expect(page.getByRole('link', { name: 'Agent guide', exact: true })).toHaveAttribute('href', './llms.txt');
    const response = await page.request.get(site + 'llms.txt');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toMatch(/^text\/plain\b/);
    const guide = await response.text();
    expect(guide).toMatch(/^# Fieldnotes\r?\n\r?\n> /);
    expect(guide).toMatch(/^### When to use this$/m);
    expect(guide).toMatch(/^## Documentation$/m);
    expect(guide).toMatch(/^## Optional$/m);
    expect(guide).toContain('technical-infographics');
    expect(guide).toContain('parseFigure');
    expect(guide).toContain('StoryFigure');
    const links = [...guide.matchAll(/^- \[[^\]]+\]\(([^)]+)\)(?:: .+)?$/gm)].map(match => match[1]);
    expect(links).toHaveLength(7);
    for (const path of links.filter(path => !path.startsWith('https:'))) {
      expect((await page.request.get(new URL(path, site).href)).status(), path).toBe(200);
    }
  });

  for (const [path, title, reference] of [
    ['about', 'About Fieldnotes', 'https://github.com/Tjeerd-menno'],
    ['contact', 'Contact Fieldnotes', 'https://github.com/Tjeerd-menno/fieldnotes-technical-infographics/issues'],
    ['privacy', 'Fieldnotes privacy', 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement']
  ]) {
    test(path + ' is a standalone trust page', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 700 });
      const response = await page.goto(site + path);
      expect(response.status()).toBe(200);
      expect(page.url()).toBe(site + path + '/');
      await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
      expect((await page.getByRole('main').locator('p').allTextContents()).join(' ').trim().length).toBeGreaterThan(500);
      await expect(page.getByRole('main').locator('a[href="' + reference + '"]')).toBeVisible();
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', publicSite + path + '/');
      await expect(page.getByRole('link', { name: 'Fieldnotes gallery' })).toHaveAttribute('href', '../');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
    });
  }
});
