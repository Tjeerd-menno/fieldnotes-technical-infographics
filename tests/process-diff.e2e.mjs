import assert from 'node:assert/strict';
import { test } from 'node:test';
import { diffSteps, markdownSummary } from '../bin/process-diff.mjs';

const process = (...steps) => ({ id: 'release', steps });
const step = (label, caption = label) => ({ label, caption });

test('reports all four kinds, including a moved step whose label and caption both changed', () => {
  const collect = step('Collect'), review = step('Review'), retire = step('Retire');
  const save = { id: 'save', ...step('Save', 'Record it.'), icon: 'lab:notes' };
  const publish = { id: 'save', ...step('Publish', 'Share it.') };
  const prep = step('Prepare');
  const result = diffSteps(process(collect, retire, review, save), process(prep, publish, review, collect));
  assert.equal(result.changed, true);
  assert.deepEqual(result.added, [{ position: 1, step: prep }]);
  assert.deepEqual(result.removed, [{ position: 2, step: retire }]);
  assert.deepEqual(result.reordered.map(x => [x.label, x.beforePosition, x.afterPosition, x.beforeRank, x.afterRank]),
    [['Publish', 4, 2, 3, 1], ['Collect', 1, 4, 1, 3]]);
  assert.deepEqual(result.edited, [{ id: 'save', label: 'Publish', beforePosition: 4, afterPosition: 2,
    fields: { label: { before: 'Save', after: 'Publish' }, caption: { before: 'Record it.', after: 'Share it.' },
      icon: { before: 'lab:notes', after: null } } }]);
});

test('ignores index shifts and pairs anonymous renames or caption edits when identifiable', () => {
  const a = step('A', 'Original'), b = step('B', 'Keep');
  const result = diffSteps(process(a, b), process(step('Intro'), step('A', 'Updated'), step('Renamed', 'Keep')));
  assert.deepEqual(result.reordered, []);
  assert.deepEqual(result.removed, []);
  assert.deepEqual(result.edited.map(x => x.fields), [
    { caption: { before: 'Original', after: 'Updated' } }, { label: { before: 'B', after: 'Renamed' } }
  ]);
});

test('matches identical occurrences first and leaves ambiguous replacements as add/remove', () => {
  const a = step('Review', 'First'), b = step('Review', 'Second');
  const result = diffSteps(process(a, a, b), process(a, step('Review', 'Third'), a));
  assert.deepEqual(result.edited.map(x => [x.beforePosition, x.afterPosition]), [[3, 2]]);
  const ambiguous = diffSteps(process(a, b), process(step('Review', 'Third'), step('Review', 'Fourth')));
  assert.equal(ambiguous.removed.length, 2);
  assert.equal(ambiguous.added.length, 2);
  assert.deepEqual(ambiguous.edited, []);
  assert.equal(diffSteps(process(a, a), process(a, a)).changed, false);
});

test('allows an anonymous step to acquire an ID and keeps distinct IDs separate', () => {
  const a = step('Check');
  const identified = { ...a, id: 'check' };
  assert.deepEqual(diffSteps(process(a), process(identified)).edited[0].fields, { id: { before: null, after: 'check' } });
  const replacement = diffSteps(process(identified), process({ ...a, id: 'other' }));
  assert.equal(replacement.removed.length, 1);
  assert.equal(replacement.added.length, 1);
  assert.deepEqual(replacement.edited, []);
});

test('Markdown keeps source text literal and long edits brief while JSON retains the full change', () => {
  const label = '[Review] <draft>';
  const long = 'Long caption. '.repeat(30);
  const result = diffSteps(process(step(label, 'Short')), process(step(label, long)));
  assert.equal(result.edited[0].fields.caption.after, long);
  assert.match(markdownSummary(result), /&#91;Review&#93; &#60;draft&#62;.*caption changed/);
  assert.ok(!markdownSummary(result).includes(long));
  assert.match(markdownSummary(diffSteps(process(step('A')), process(step('A')))), /No step changes/);
});
