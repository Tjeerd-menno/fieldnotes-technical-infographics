import { lstat, readFile } from 'node:fs/promises';
import { join, posix } from 'node:path';
import { stdin } from 'node:process';
import { init, parse } from './vendor/es-module-lexer.mjs';

const chunks = [];
for await (const chunk of stdin) chunks.push(chunk);
const { repository } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
const files = JSON.parse(await readFile(repository.files.file, 'utf8'));
const project = repository.project ? `${repository.project}/` : '';
const modules = new Map();
for (const path of files) {
  if (!path.startsWith(`${project}bin/`) || !path.endsWith('.mjs')) continue;
  const file = join(repository.root, path);
  const stat = await lstat(file).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (stat?.isFile()) modules.set(path.slice(project.length), await readFile(file, 'utf8'));
}
const entities = [...modules.keys()].map(path => ({
  id: path,
  kind: 'module',
  label: posix.basename(path),
  evidence: [{ kind: 'source', source: path }],
  confidence: 'authoritative'
}));

await init;
const imports = new Map();
for (const [from, source] of modules) {
  const [specifiers] = parse(source, from);
  for (const { s, e, ss, d } of specifiers) {
    const raw = source.slice(s, e);
    // Code generation is disabled. Read literal specifiers without evaluating them.
    const relative = d < 0 ? raw : /^(['"])([^'"\\]*)\1$/u.exec(raw)?.[2];
    if (!relative || !/^\.\.?\/[\w./-]+$/u.test(relative)) continue;
    const to = posix.normalize(posix.join(posix.dirname(from), relative));
    if (!modules.has(to)) continue;
    const id = `${from} imports ${to}`;
    let edge = imports.get(id);
    if (!edge) {
      edge = { id, kind: 'imports', from, to, evidence: [], confidence: 'authoritative' };
      imports.set(id, edge);
    }
    const line = source.slice(0, ss).split('\n').length;
    edge.evidence.push({ kind: 'import', source: from, location: { line } });
  }
}

const presence = entities.length
  ? { presence: 'present' }
  : { presence: 'absent', missingInputs: ['bin/fieldnotes.mjs'] };
console.log(JSON.stringify({ protocolVersion: 0, schema: 'graph/v0', entities, relationships: [...imports.values()], ...presence }));
