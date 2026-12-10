import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'lib',
    license: { fileName: 'THIRD_PARTY_NOTICES.md' },
    lib: {
      entry: {
        index: resolve('packages/infographics/library.ts'),
        core: resolve('packages/infographics/core.ts'),
        export: resolve('packages/infographics/export.ts')
      },
      formats: ['es'],
      cssFileName: 'fonts',
      fileName: (_, name) => `${name}.js`
    },
    rolldownOptions: {
      external: /^(?:react(?:-dom)?|motion|roughjs|d3-scale)(?:\/|$)/,
      output: { comments: { legal: true } }
    }
  }
});
