// Regenerate packages/infographics/lucide-icons.ts from an unpacked lucide npm package.
// Usage: npm pack lucide && tar xzf lucide-*.tgz && node scripts/vendor-lucide.mjs package packages/infographics/lucide-icons.ts
import { readFileSync, writeFileSync } from 'node:fs';
const [dir, out] = process.argv.slice(2);
const names = `activity bell-ring bot box calendar check circle-check circle-x clock cloud code cog cpu database eye file-text flag folder gauge git-branch git-commit-horizontal git-merge git-pull-request globe hard-drive inbox key-round laptop layers link list-checks lock mail message-square monitor network package plug refresh-cw repeat rocket rotate-ccw search send server settings shield-check smartphone sparkles terminal thermometer timer triangle-exclamation-point user users webhook wifi workflow zap`.split(' ');
const lic = readFileSync(dir + '/LICENSE', 'utf8');
const version = JSON.parse(readFileSync(dir + '/package.json', 'utf8')).version;
let body = '';
for (const n of names) {
  const src = readFileSync(`${dir}/dist/esm/icons/${n}.mjs`, 'utf8');
  const arr = src.slice(src.indexOf('= [') + 2, src.lastIndexOf('];') + 1).replace(/\s+/g, ' ').replace(/(\w+): /g, '"$1": ');
  const nodes = JSON.parse(arr);
  body += `  '${n}': ${JSON.stringify(nodes)},\n`;
}
writeFileSync(out, `// Lucide icons v${version}, ISC License, https://lucide.dev
// Geometry copied from the lucide npm package by scripts/vendor-lucide.mjs. Regenerate rather than edit by hand.
/*! @license
${lic.trim()}
*/

/** A Lucide icon as [element, attributes] pairs on a 24 × 24 grid. */
export type LucideNode = readonly (readonly [string, Readonly<Record<string, string>>])[];

export const lucideIconNodes: Readonly<Record<string, LucideNode>> = {
${body}};
`);
console.log(names.length);
