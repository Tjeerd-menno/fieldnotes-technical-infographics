#!/usr/bin/env node
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { readProcess } from './process-input.mjs';
import { diffSteps, markdownSummary } from './process-diff.mjs';

const usage = `Fieldnotes — validate, render and compare process figures

  fieldnotes validate <process.json> [--json]
  fieldnotes render <process.json> [--out <directory>] [--json]
  fieldnotes diff <before.json> <after.json> [--json]

Render writes README.md, figure.svg and slides.md into --out (default: ./<process-id>).
Diff prints a Markdown step summary by default. A successful comparison exits zero, including when steps changed.
Use --json for a single JSON result on stdout, including errors. Failures exit nonzero.`;

const args = process.argv.slice(2);
const json = args.includes('--json');
try {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: { out: { type: 'string' }, json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } }
  });
  if (values.help) {
    console.log(json ? JSON.stringify({ ok: true, help: usage }) : usage);
  } else if (positionals[0] === 'diff') {
    if (positionals.length !== 3 || values.out !== undefined) throw new Error(usage);
    const before = await readProcess(positionals[1]);
    const after = await readProcess(positionals[2]);
    const result = diffSteps(before, after);
    console.log(json ? JSON.stringify({ ok: true, ...result }) : markdownSummary(result));
  } else {
    const [command, file] = positionals;
    if (!['validate', 'render'].includes(command) || positionals.length !== 2 ||
        (values.out !== undefined && (command !== 'render' || !values.out.trim()))) {
      throw new Error(usage);
    }
    const input = resolve(file);
    const spec = await readProcess(input);

    const result = { ok: true, input, id: spec.id, steps: spec.steps.length };
    if (command === 'render') {
      const { renderProcess } = await import('./render-process.mjs');
      result.files = await renderProcess(spec, resolve(values.out ?? spec.id));
    }
    console.log(json ? JSON.stringify(result) : [
      `Valid process "${spec.id}" (${result.steps} steps).`, ...Object.values(result.files ?? {})
    ].join('\n'));
  }
} catch (error) {
  if (json) console.log(JSON.stringify({ ok: false, error: error.message }));
  else console.error(`fieldnotes: ${error.message}`);
  process.exitCode = 1;
}
