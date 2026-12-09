import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { plain } from '../bin/markdown.mjs';
import { diffSteps, markdownSummary } from '../bin/process-diff.mjs';
import { parseProcess } from '../bin/process-input.mjs';
import { processSvg } from '../bin/render-process.mjs';

const exec = promisify(execFile);
async function git(...args) {
  const { stdout } = await exec('git', args, { maxBuffer: 64 * 1024 * 1024 });
  return stdout;
}

async function snapshot(mode, oid, path) {
  if (!mode.startsWith('100') || !/\.json$/i.test(path)) return {};
  const source = (await git('cat-file', 'blob', oid)).replace(/^\uFEFF/, '');
  const named = /\.process\.json$/i.test(path);
  let data;
  try {
    data = JSON.parse(source);
  } catch (error) {
    return { candidate: named || /"kind"\s*:\s*"process"/.test(source), error: error.message };
  }
  if (!named && data?.kind !== 'process') return {};
  try {
    return { candidate: true, spec: parseProcess(data) };
  } catch (error) {
    return { candidate: true, error: error.message };
  }
}

function html(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function preview(side, { spec, error }) {
  let content = '<p>No process on this side.</p>';
  if (error) content = `<p>Invalid process: ${html(error)}</p>`;
  if (spec) {
    const alt = [spec.title, spec.description, ...spec.steps.map(step => `${step.label}. ${step.caption}`)].join(' ');
    const image = Buffer.from(processSvg(spec)).toString('base64');
    content = `<img alt="${html(alt)}" src="data:image/svg+xml;base64,${image}">`;
  }
  return `<section><h3>${side}</h3>${content}</section>`;
}

function changes(before, after) {
  if (before.error || after.error) {
    return [['Before', before], ['After', after]].filter(([, side]) => side.error)
      .map(([label, side]) => `- **${label} is invalid** — ${plain(side.error)}`);
  }
  const empty = { id: (after.spec ?? before.spec).id, steps: [] };
  const diff = diffSteps(before.spec ?? empty, after.spec ?? empty);
  const lines = markdownSummary(diff).split('\n').slice(2);
  if (before.spec && after.spec) {
    const fields = ['id', 'title', 'description'].filter(key => before.spec[key] !== after.spec[key]);
    if (fields.length) lines.unshift(`- **Figure updated** — ${fields.join(', ')}.`);
  }
  return lines;
}

async function review(base, head, directory) {
  const commit = async ref => (await git('rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`)).trim();
  const headSha = await commit(head);
  const ancestor = (await git('merge-base', await commit(base), headSha)).trim();
  const records = (await git('diff', '--raw', '--no-abbrev', '-z', '--find-renames', ancestor, headSha, '--')).split('\0');
  const sections = [], summary = [];
  let failed = false;
  for (let i = 0; records[i];) {
    const [oldMode, newMode, oldOid, newOid, status] = records[i++].slice(1).split(' ');
    const oldPath = records[i++];
    const newPath = status.startsWith('R') ? records[i++] : oldPath;
    const before = await snapshot(oldMode, oldOid, oldPath);
    const after = await snapshot(newMode, newOid, newPath);
    if (!before.candidate && !after.candidate) continue;

    failed ||= Boolean(after.error);
    const path = oldPath === newPath ? newPath : `${oldPath} → ${newPath}`;
    const statusText = before.error || after.error ? 'Validation' : !before.spec ? 'Added' : !after.spec ? 'Deleted'
      : oldPath !== newPath ? 'Renamed' : 'Modified';
    const lines = changes(before, after);
    summary.push(`**${statusText} · ${plain(path)}**\n\n${lines.slice(0, 6).join('\n')}` +
      (lines.length > 6 ? `\n- … ${lines.length - 6} more in the preview report.` : ''));
    sections.push(`<article><h2>${html(statusText)} · ${html(path)}</h2>
<div class="pair">${preview('Before', before)}${preview('After', after)}</div>
<details><summary>Full Markdown summary</summary><pre>${html(lines.join('\n'))}</pre></details></article>`);
  }

  await mkdir(directory, { recursive: false });
  if (sections.length) {
    await writeFile(join(directory, 'fieldnotes-previews.html'), `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
<title>Fieldnotes process review</title>
<style>body{margin:2rem;color:#242b24;background:#faf7ed;font:1rem/1.5 system-ui}article{border-top:1px solid #b3b9ab;padding:1rem 0}h2,pre{overflow-wrap:anywhere}pre{white-space:pre-wrap}.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}img{width:100%;height:auto}summary{cursor:pointer}@media(max-width:720px){.pair{grid-template-columns:1fr}}</style>
<main><h1>Fieldnotes process review</h1><p>Merge base <code>${ancestor.slice(0, 12)}</code> → PR head <code>${headSha.slice(0, 12)}</code></p>
${sections.join('\n')}</main></html>\n`);
  }
  // Keep the Actions summary short even for large PRs. The artifact contains every change.
  const overview = summary.slice(0, 12).map(block => block.length > 2400 ? block.slice(0, 2399) + '…' : block);
  if (summary.length > overview.length) overview.push(`${summary.length - overview.length} more processes in the preview report.`);
  if (!summary.length) overview.push('No process JSON changes.');
  await writeFile(join(directory, 'summary.md'), ['## Fieldnotes process review', ...overview, ''].join('\n\n'));
  if (failed) process.exitCode = 1;
}

try {
  const args = process.argv.slice(2);
  if (args.length !== 3) throw new Error('Usage: review-processes <base-ref> <head-ref> <new-output-directory>');
  await review(...args);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
