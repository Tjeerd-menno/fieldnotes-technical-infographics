import { readFile } from 'node:fs/promises';

export default {
  slidev: { vuejsx: { exclude: /[\\/]figures[\\/]/, tsTransform: 'built-in' } },
  build: { license: { fileName: 'THIRD_PARTY_NOTICES.md' } },
  plugins: [{
    name: 'fieldnotes-font-notices',
    apply: 'build',
    async generateBundle() {
      const notice = new URL('THIRD_PARTY_NOTICES.md', import.meta.resolve('@fieldnotes/infographics/fonts.css'));
      this.emitFile({ type: 'asset', fileName: 'FIELDNOTES_NOTICES.md', source: await readFile(notice, 'utf8') });
    }
  }]
};
