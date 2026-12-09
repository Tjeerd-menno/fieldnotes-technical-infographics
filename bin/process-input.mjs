import { readFile } from 'node:fs/promises';
import { parseFigure } from '../lib/core.js';

// XML 1.0 cannot represent these characters even as numeric references.
function checkText(value, path) {
  if (/[^\u{9}\u{A}\u{D}\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/u.test(value)) {
    throw new TypeError(`${path} contains a character that cannot be represented in SVG`);
  }
}

export function parseProcess(data) {
  const spec = parseFigure(data);
  if (spec.kind !== 'process') throw new TypeError('kind must be process for this command');
  checkText(spec.title, 'title');
  checkText(spec.description, 'description');
  spec.steps.forEach(({ label, caption }, i) => {
    checkText(label, `steps[${i}].label`);
    checkText(caption, `steps[${i}].caption`);
  });
  return spec;
}

export async function readProcess(file) {
  try {
    return parseProcess(JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, '')));
  } catch (error) {
    throw new Error(`${file}: ${error.message}`, { cause: error });
  }
}
