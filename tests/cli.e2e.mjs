import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const npm = (args, cwd) => exec(process.execPath, [process.env.npm_execpath, ...args], { cwd });

test('a documentation repository can install, validate, render and diff with the packaged binary', async t => {
  const project = await mkdtemp(join(tmpdir(), 'fieldnotes docs '));
  t.after(() => rm(project, { recursive: true, force: true }));
  const releaseTarball = process.env.FIELDNOTES_PACKAGE_TARBALL;
  if (releaseTarball) {
    await copyFile(releaseTarball, join(project, 'fieldnotes.tgz'));
  } else {
    await npm(['pack', '--ignore-scripts', '--pack-destination', project], resolve('.'));
  }
  const [filename] = await readdir(project);
  await writeFile(join(project, 'package.json'), '{"name":"example-docs","private":true}');
  const { version } = JSON.parse(await readFile('node_modules/react/package.json', 'utf8'));
  await npm(['install', '--no-audit', '--no-fund', '--ignore-scripts', '--prefer-online',
    './' + filename, `react@${version}`, `react-dom@${version}`], project);
  const library = await readFile(join(project, 'node_modules', '@fieldnotes-ti', 'infographics', 'lib', 'index.js'), 'utf8');
  assert.match(library, /Lucide Icons and Contributors/);
  assert.match(library, /Cole Bemis/);
  const cli = async (...args) => {
    const { stdout } = await npm(['exec', '--offline', '--', 'fieldnotes', ...args, '--json'], project);
    return JSON.parse(stdout);
  };
  const fails = async (args, pattern) => {
    await assert.rejects(() => cli(...args), error => {
      const { ok, error: message } = JSON.parse(error.stdout);
      assert.equal(ok, false);
      assert.match(message, pattern);
      return error.code === 1;
    });
  };

  const file = 'procedure draft.json';
  const input = join(project, file);
  const spec = { kind: 'process', id: 'release-review', title: 'Review "A & B"',
    description: 'Check the review.', steps: [{ label: 'Review <draft>', caption: 'Read [the notes].', icon: 'streamline-ultimate-color:notes-paper-text' }] };
  await writeFile(input, JSON.stringify(spec));
  const { input: validatedPath, ...valid } = await cli('validate', file);
  assert.equal(relative(project, validatedPath), file);
  assert.deepEqual(valid, { ok: true, id: spec.id, steps: 1 });
  assert.ok(!(await readdir(project)).includes(spec.id));
  const first = await cli('render', file);
  assert.equal(relative(project, first.files['README.md']), join(spec.id, 'README.md'));
  assert.match(await readFile(first.files['figure.svg'], 'utf8'), /CC BY 4\.0/);
  assert.match(await readFile(first.files['slides.md'], 'utf8'), /clicks: 0/);

  const out = 'docs/guide assets';
  const destination = join(project, out);
  await mkdir(destination, { recursive: true });
  const manual = join(destination, 'README.md');
  await writeFile(manual, '# My documentation');
  await fails(['render', file, '--out', out], /belongs to another document/);
  assert.deepEqual(await readdir(destination), ['README.md']);
  assert.equal(await readFile(manual, 'utf8'), '# My documentation');
  await rm(manual);
  await cli('render', file, '--out', out);
  const baseline = 'before review.json';
  await writeFile(join(project, baseline), JSON.stringify(spec));
  spec.steps.push({ label: 'Approve', caption: 'Record the decision.' });
  await writeFile(input, JSON.stringify(spec));
  const updated = await cli('render', file, '--out', out);
  assert.match(await readFile(manual, 'utf8'), /2\. \*\*Approve\*\*/);
  assert.match(await readFile(updated.files['slides.md'], 'utf8'), /clicks: 1/);
  assert.match(await readFile(updated.files['figure.svg'], 'utf8'), /id="step-2"/);
  const diff = await cli('diff', baseline, file);
  assert.deepEqual(diff.added, [{ position: 2, step: spec.steps[1] }]);
  assert.deepEqual(diff.reordered, []);
  const summary = await npm(['exec', '--offline', '--', 'fieldnotes', 'diff', baseline, file], project);
  assert.match(summary.stdout, /- \*\*Added\*\* “Approve” at step 2/);
  await fails(['diff', baseline], /fieldnotes diff/);

  await writeFile(join(project, 'dusk.json'), JSON.stringify({ extends: 'night', paper: '#1d1f2b', surface: '#252838' }));
  const dusk = await cli('theme', 'dusk.json');
  assert.equal(dusk.ok, true);
  assert.equal(dusk.theme.paper, '#1d1f2b');
  assert.equal((await cli('theme', 'blueprint')).theme.ink, '#193650');
  const themed = await cli('render', file, '--out', 'dusk figure', '--theme', 'dusk.json');
  assert.equal(themed.warnings, undefined);
  assert.match(await readFile(themed.files['figure.svg'], 'utf8'), /fill="#1d1f2b"/);
  await writeFile(join(project, 'faint.json'), JSON.stringify({ muted: '#cccccc' }));
  await fails(['theme', 'faint.json'], /text pairs fall below 4\.5:1/);
  const faint = await cli('render', file, '--out', 'faint figure', '--theme', 'faint.json');
  assert.match(faint.warnings[0], /muted on paper has contrast/);
  await fails(['render', file, '--theme', 'sepia'], /Unknown theme "sepia"/);
  await writeFile(join(project, 'typo.json'), JSON.stringify({ mutd: '#000000' }));
  await fails(['render', file, '--out', 'typo', '--theme', 'typo.json'], /typo\.json: Unknown theme token "mutd"/);
  assert.ok(!(await readdir(project)).includes('typo'));
  await fails(['validate', file, '--theme', 'night'], /fieldnotes render/);
  await writeFile(input, JSON.stringify({ ...spec, steps: [{ label: 'Review' }] }));
  await fails(['validate', file], /steps\[0\]\.caption/);
  await fails(['diff', baseline, file], /procedure draft\.json: steps\[0\]\.caption/);
  await fails(['render', file, '--out', 'invalid'], /steps\[0\]\.caption/);
  assert.ok(!(await readdir(project)).includes('invalid'));
  await writeFile(input, '{');
  await fails(['validate', file], /JSON/i);
  await fails(['diff', file, baseline], /procedure draft\.json: .*JSON/i);
  await writeFile(input, JSON.stringify({ ...spec, steps: spec.steps.map(s => ({ ...s, id: 'duplicate' })) }));
  await fails(['diff', baseline, file], /steps\[1\]\.id must be unique/);
});
