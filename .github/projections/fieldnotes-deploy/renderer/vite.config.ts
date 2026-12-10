import { rendererConfig } from '@githubnext/projections-sdk/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  ...rendererConfig({
    view: 'src/view.tsx',
    name: 'fieldnotes-workflow',
    title: 'Fieldnotes graph',
    accepts: [{ schema: 'dag/v0' }, { schema: 'graph/v0' }],
    comparisonModes: ['diff', 'animated']
  }),
  esbuild: { jsx: 'automatic' },
  resolve: { dedupe: ['react', 'react-dom'] }
});
