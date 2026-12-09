import { copyFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const dist = resolve(root, 'dist-azure');
const source = resolve(root, 'deploy/azure');
const api = resolve(root, 'dist-azure-api');
const pages = resolve(api, 'pages');

await mkdir(pages, { recursive: true });
await Promise.all([
  ...['index.html', 'index.md', '404.html', '404.md'].map(file =>
    copyFile(resolve(dist, file), resolve(pages, file))),
  ...['host.json', 'index.mjs', 'package.json', 'package-lock.json'].map(file =>
    copyFile(resolve(source, 'api', file), resolve(api, file))),
  copyFile(resolve(import.meta.dirname, 'accept.mjs'), resolve(api, 'accept.mjs')),
  copyFile(resolve(source, 'staticwebapp.config.json'), resolve(dist, 'staticwebapp.config.json'))
]);
