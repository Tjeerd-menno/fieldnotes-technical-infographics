import { resolve } from 'node:path';
import { readFile, writeFile } from 'node:fs/promises';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { sitePages } from './apps/gallery/site-pages.ts';

const noticeName = 'THIRD_PARTY_NOTICES.md';
function inlineNotices(outDir: string): Plugin {
  return {
    name: 'fieldnotes-inline-notices',
    apply: 'build',
    async writeBundle() {
      const index = resolve(outDir, 'index.html');
      const [html, notices] = await Promise.all([
        readFile(index, 'utf8'), readFile(resolve(outDir, noticeName), 'utf8')
      ]);
      const escaped = notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
      await writeFile(index, html.replace('</body>', () =>
        `<template id="third-party-notices"><pre>${escaped}</pre></template>\n</body>`));
    }
  };
}

export default defineConfig(({ mode }) => {
  const azure = mode === 'azure';
  const outDir = resolve(azure ? 'dist-azure' : 'dist');
  return {
    root: 'apps/gallery',
    base: azure ? '/' : './',
    plugins: [react(), !azure && viteSingleFile(), sitePages(), inlineNotices(outDir)],
    build: {
      outDir,
      emptyOutDir: true,
      license: { fileName: noticeName },
      rolldownOptions: { output: { comments: { legal: true } } }
    }
  };
});
