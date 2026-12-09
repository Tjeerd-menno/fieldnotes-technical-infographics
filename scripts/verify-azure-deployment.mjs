import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';

const site = new URL(process.env.FIELDNOTES_SITE_URL ?? 'https://fieldnotes.tjeerdmenno.net/');
const missing = 'fieldnotes-readiness-probe/missing';

const expectations = await Promise.all([
  { path: '', file: 'index.html', type: 'text/html', status: 200, negotiated: true },
  { path: '', file: 'index.md', type: 'text/markdown', status: 200, negotiated: true },
  { path: missing, file: '404.html', type: 'text/html', status: 404, negotiated: true },
  { path: missing, file: '404.md', type: 'text/markdown', status: 404, negotiated: true },
  { path: 'llms.txt', file: 'llms.txt', type: 'text/plain', status: 200 },
  { path: 'robots.txt', file: 'robots.txt', type: 'text/plain', status: 200 }
].map(async expectation => ({
  ...expectation,
  body: await readFile(new URL('../dist-azure/' + expectation.file, import.meta.url), 'utf8')
})));

const attempts = 6;
for (let attempt = 1; attempt <= attempts; attempt++) {
  try {
    const results = await Promise.all(expectations.map(async ({ path, type, status, negotiated, body }) => {
      const label = '/' + path + ' with Accept ' + type;
      const response = await fetch(new URL(path, site), {
        headers: { Accept: type, 'Cache-Control': 'no-cache' },
        redirect: 'manual',
        signal: AbortSignal.timeout(15_000)
      });
      assert.equal(response.status, status, label);
      assert.equal(response.headers.get('Content-Type')?.split(';')[0], type, label);
      if (negotiated) {
        const vary = response.headers.get('Vary')?.toLowerCase().split(',').map(value => value.trim());
        assert.ok(vary?.includes('accept'), label + ' has no Vary: Accept');
      }
      assert.ok(await response.text() === body, label + ' differs from the built file');
      return label + ' returned HTTP ' + status;
    }));
    for (const result of results) console.log(result);
    break;
  } catch (error) {
    if (attempt === attempts) throw error;
    console.warn('Azure verification attempt ' + attempt + ' failed. ' + error.message);
    await delay(10_000);
  }
}
