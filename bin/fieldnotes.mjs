#!/usr/bin/env node
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { readProcess } from './process-input.mjs';
import { diffSteps, markdownSummary } from './process-diff.mjs';
import { contrastFailures, describeFailure, readTheme } from './theme-input.mjs';

const usage = `Fieldnotes — validate, render and compare process figures

  fieldnotes validate <process.json> [--json]
  fieldnotes render <process.json> [--out <directory>] [--theme <theme>] [--json]
  fieldnotes diff <before.json> <after.json> [--json]
  fieldnotes theme <theme> [--json]

Render writes README.md, figure.svg and slides.md into --out (default: ./<process-id>).
--theme is paper (default), night, blueprint, or a path to a .json theme file.
Theme validates a theme and checks its text contrast. It exits nonzero when a pair falls below 4.5:1.
Diff prints a Markdown step summary by default. A successful comparison exits zero, including when steps changed.
Use --json for a single JSON result on stdout, including errors. Failures exit nonzero.`;

const args = process.argv.slice(2);
const json = args.includes('--json');
try {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: { out: { type: 'string' }, theme: { type: 'string' }, json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } }
  });
  if (values.help) {
    console.log(json ? JSON.stringify({ ok: true, help: usage }) : usage);
  } else if (positionals[0] === 'diff') {
    if (positionals.length !== 3 || values.out !== undefined || values.theme !== undefined) throw new Error(usage);
    const before = await readProcess(positionals[1]);
    const after = await readProcess(positionals[2]);
    const result = diffSteps(before, after);
    console.log(json ? JSON.stringify({ ok: true, ...result }) : markdownSummary(result));
  } else if (positionals[0] === 'theme') {
    if (positionals.length !== 2 || values.out !== undefined || values.theme !== undefined) throw new Error(usage);
    const { name, file, theme } = await readTheme(positionals[1]);
    const failures = contrastFailures(theme);
    const result = { ok: failures.length === 0, ...(name ? { name } : { input: file }), theme,
      contrast: failures.map(describeFailure) };
    if (failures.length) result.error = `${failures.length} text pairs fall below 4.5:1 contrast`;
    if (json) console.log(JSON.stringify(result));
    else if (failures.length) console.error(result.contrast.map(line => `fieldnotes: ${line}`).join('\n'));
    else console.log(`Valid theme ${name ?? file}. All text pairs reach 4.5:1 contrast.`);
    if (failures.length) process.exitCode = 1;
  } else {
    const [command, file] = positionals;
    if (!['validate', 'render'].includes(command) || positionals.length !== 2 ||
        (values.out !== undefined && (command !== 'render' || !values.out.trim())) ||
        (values.theme !== undefined && (command !== 'render' || !values.theme.trim()))) {
      throw new Error(usage);
    }
    const input = resolve(file);
    const spec = await readProcess(input);
    const { theme } = values.theme ? await readTheme(values.theme.trim()) : {};

    const result = { ok: true, input, id: spec.id, steps: spec.steps.length };
    if (command === 'render') {
      const { renderProcess } = await import('./render-process.mjs');
      result.files = await renderProcess(spec, resolve(values.out ?? spec.id), theme);
      const warnings = theme ? contrastFailures(theme).map(describeFailure) : [];
      if (warnings.length) result.warnings = warnings;
    }
    if (!json) result.warnings?.forEach(warning => console.error(`fieldnotes: warning: ${warning}`));
    console.log(json ? JSON.stringify(result) : [
      `Valid process "${spec.id}" (${result.steps} steps).`, ...Object.values(result.files ?? {})
    ].join('\n'));
  }
} catch (error) {
  if (json) console.log(JSON.stringify({ ok: false, error: error.message }));
  else console.error(`fieldnotes: ${error.message}`);
  process.exitCode = 1;
}
