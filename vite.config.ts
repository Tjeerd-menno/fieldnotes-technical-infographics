import { resolve } from 'node:path';
import { readFile, writeFile } from 'node:fs/promises';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { sitePages } from './apps/gallery/site-pages.ts';

const noticeName = 'THIRD_PARTY_NOTICES.md';
function inlineNotices(outDir: string, pages: readonly string[]): Plugin {
  return {
    name: 'fieldnotes-inline-notices',
    apply: 'build',
    async writeBundle() {
      const notices = await readFile(resolve(outDir, noticeName), 'utf8');
      const escaped = notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
      await Promise.all(pages.map(async page => {
        const path = resolve(outDir, page);
        const html = await readFile(path, 'utf8');
        await writeFile(path, html.replace('</body>', () =>
          `<template id="third-party-notices"><pre>${escaped}</pre></template>\n</body>`));
      }));
    }
  };
}

export default defineConfig(({ mode }) => {
  const azure = mode === 'azure';
  const projectionsOnly = mode === 'projections';
  const outDir = resolve(azure ? 'dist-azure' : 'dist');
  // Build each offline page on its own so both can be opened over file://.
  const pages = azure ? ['index.html', 'projections/index.html']
    : [projectionsOnly ? 'projections/index.html' : 'index.html'];
  return {
    root: 'apps/gallery',
    base: azure ? '/' : './',
    publicDir: projectionsOnly ? false : 'public',
    plugins: [react(), !azure && viteSingleFile(), sitePages({ projectionsOnly }), inlineNotices(outDir, pages)],
    build: {
      outDir,
      emptyOutDir: !projectionsOnly,
      license: { fileName: noticeName },
      rolldownOptions: {
        input: pages.map(page => resolve('apps/gallery', page)),
        output: { comments: { legal: true } }
      }
    }
  };
});
