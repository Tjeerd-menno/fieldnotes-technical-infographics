import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const starter = resolve(root, 'examples/slidev');
const [owner, repository] = (process.env.GITHUB_REPOSITORY ?? 'Tjeerd-menno/fieldnotes-technical-infographics').split('/');
const sites = [
  { url: new URL(`https://${owner.toLowerCase()}.github.io/${repository}/`), directory: 'dist', azure: false },
  { url: new URL('https://fieldnotes.tjeerdmenno.net/'), directory: 'dist-azure', azure: true }
];

function node(args, { cwd = root, env = process.env } = {}) {
  execFileSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
}

function npm(args, options) {
  node([process.env.npm_execpath, ...args], options);
}

for (const { url, directory, azure } of sites) {
  console.log(`\nBuilding and verifying ${url.href}`);
  const env = {
    ...process.env,
    FIELDNOTES_SITE_URL: url.href,
    FIELDNOTES_READINESS_DIR: azure ? directory : undefined,
    FIELDNOTES_PROBE_LIVE_URL: undefined,
    FIELDNOTES_SLIDEV_URL: undefined
  };
  const options = { env };
  const slideOptions = { cwd: starter, env };
  const slides = resolve(root, directory, 'slides');

  if (azure) {
    npm(['exec', '--', 'vite', 'build', '--mode', 'azure'], options);
  } else {
    npm(['run', 'check'], options);
    npm(['run', 'check'], slideOptions);
  }

  npm(['run', 'build', '--', '--base', url.pathname + 'slides/', '--out', slides], slideOptions);
  npm(['run', 'export', '--', '--output', resolve(slides, 'fieldnotes-async-requests.pdf')], slideOptions);
  node(['scripts/build-probe-site.mjs', directory, url.pathname], options);

  if (azure) {
    node(['scripts/stage-azure.mjs'], options);
    npm(['ci', '--prefix', 'dist-azure-api', '--omit=dev'], options);
    npm(['test', '--', 'tests/readiness.spec.mjs'], options);
  }

  npm(['test', '--', '--config', 'playwright.slidev.config.ts'], options);
  npm(['run', 'test:published-probe'], options);
}

for (const task of ['test:probe', 'test:cli', 'test:review', 'export']) {
  npm(['run', task]);
}
