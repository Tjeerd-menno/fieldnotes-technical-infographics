import { plain } from './markdown.mjs';

function groups(entries, keyOf) {
  const grouped = new Map();
  for (const entry of entries) {
    const key = keyOf(entry.step);
    if (key === undefined) continue;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(entry);
  }
  return grouped;
}

export function diffSteps(before, after) {
  const positioned = (step, index) => ({ position: index + 1, step });
  const oldSteps = before.steps.map(positioned);
  const newSteps = after.steps.map(positioned);
  const removed = new Set(oldSteps);
  const added = new Set(newSteps);
  const original = new Map();

  function match(keyOf, pairIdenticalCopies = false) {
    const candidates = groups(removed, keyOf);
    for (const [key, next] of groups(added, keyOf)) {
      const prev = candidates.get(key);
      if (!prev) continue;
      if (prev.length !== 1 || next.length !== 1) {
        // Only identical, anonymous copies can be paired by occurrence.
        if (!pairIdenticalCopies || prev.some(x => x.step.id) || next.some(x => x.step.id)) continue;
      }
      for (let i = 0; i < Math.min(prev.length, next.length); i++) {
        const old = prev[i], current = next[i];
        if (old.step.id && current.step.id && old.step.id !== current.step.id) continue;
        original.set(current, old);
        removed.delete(old);
        added.delete(current);
      }
    }
  }

  match(step => step.id);
  match(step => JSON.stringify([step.label, step.caption, step.icon, step.tone]), true);
  match(step => step.label);
  match(step => step.caption);

  const oldOrder = oldSteps.filter(entry => !removed.has(entry));
  const rank = new Map(oldOrder.map((entry, i) => [entry, i + 1]));
  const reordered = [], edited = [];
  let newRank = 0;
  for (const current of newSteps) {
    const old = original.get(current);
    if (!old) continue;
    newRank++;
    const identity = { id: current.step.id ?? old.step.id, label: current.step.label,
      beforePosition: old.position, afterPosition: current.position };
    if (rank.get(old) !== newRank) {
      reordered.push({ ...identity, beforeRank: rank.get(old), afterRank: newRank });
    }
    const fields = {};
    for (const key of ['id', 'label', 'caption', 'icon', 'tone']) {
      if (old.step[key] !== current.step[key]) {
        fields[key] = { before: old.step[key] ?? null, after: current.step[key] ?? null };
      }
    }
    if (Object.keys(fields).length) edited.push({ ...identity, fields });
  }
  return {
    beforeId: before.id, afterId: after.id,
    changed: Boolean(added.size || removed.size || reordered.length || edited.length),
    added: [...added], removed: [...removed], reordered, edited
  };
}

function quote(value) {
  return value === null ? '(none)' : `“${plain(value)}”`;
}

export function markdownSummary(diff) {
  const subject = diff.beforeId === diff.afterId ? diff.afterId : `${diff.beforeId} → ${diff.afterId}`;
  const lines = [`### Step changes · ${subject}`, ''];
  if (!diff.changed) return [...lines, 'No step changes.'].join('\n');
  for (const { position, step } of diff.added) {
    lines.push(`- **Added** ${quote(step.label)} at step ${position}.`);
  }
  for (const { position, step } of diff.removed) {
    lines.push(`- **Removed** ${quote(step.label)} from step ${position}.`);
  }
  for (const move of diff.reordered) {
    const location = move.beforePosition === move.afterPosition
      ? `step ${move.afterPosition}, rank ${move.beforeRank} → ${move.afterRank} among shared steps`
      : `step ${move.beforePosition} → ${move.afterPosition}`;
    lines.push(`- **Reordered** ${quote(move.label)} (${location}).`);
  }
  for (const edit of diff.edited) {
    const changes = Object.entries(edit.fields).map(([field, { before, after }]) =>
      (before?.length ?? 0) + (after?.length ?? 0) <= 160
        ? `${field} ${quote(before)} → ${quote(after)}` : `${field} changed`);
    lines.push(`- **Edited** ${quote(edit.label)} (step ${edit.afterPosition}) — ${changes.join(', ')}.`);
  }
  return lines.join('\n');
}
