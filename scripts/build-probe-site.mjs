import { execFileSync } from 'node:child_process';
import { copyFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const [output, base] = process.argv.slice(2);
const site = resolve(output);
const starter = resolve(import.meta.dirname, '../examples/slidev');
const example = 'temperature-probe';
const slidePath = 'slides/' + example;
const manual = join(site, 'examples/slidev', example);

execFileSync(process.execPath, [
  join(starter, 'node_modules/@slidev/cli/bin/slidev.mjs'), 'build', example + '/slides.md',
  '--base', base + slidePath + '/', '--out', join(site, slidePath)
], { cwd: starter, stdio: 'inherit' });

await mkdir(manual, { recursive: true });
for (const file of ['README.md', 'figure.svg']) {
  await copyFile(join(starter, example, file), join(manual, file));
}
