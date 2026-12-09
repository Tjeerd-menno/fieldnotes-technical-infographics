import { scaleLinear } from 'd3-scale';
import type { BarDatum, ProcessStep } from './core.js';

export const rowHeight = 62;
export const firstRow = 180;

/** Return the plot axis and a zero-based scale for prevalidated data. */
export function layoutBars(data: readonly BarDatum[], width: number, top = firstRow, labelLength = 23) {
  const maximum = data.reduce((highest, mark) => Math.max(highest, mark.value), 0);
  const x = scaleLinear([0, maximum || 1], [0, width]);
  const ticks = x.ticks(4).filter(Number.isFinite);
  let axis = top;
  const rows = data.map(datum => {
    const lines = wrapWords(datum.label, labelLength);
    const height = Math.max(rowHeight, 19 * lines.length + 20);
    const row = { ...datum, lines, middle: axis + (height - 26) / 2 };
    axis += height;
    return row;
  });
  return { x, ticks: ticks.length > 1 ? ticks : [0, maximum || 1], rows, bottom: Math.max(top, axis - 22) };
}

/** Split on word boundaries while preserving all source text in the figure. */
export function wrapWords(text: string, preferredLength: number): string[] {
  const lines: string[] = [];
  let line = '';
  const words = text.split(/\s+/u).flatMap(word => {
    const letters = Array.from(word);
    return Array.from({ length: Math.ceil(letters.length / preferredLength) }, (_, index) =>
      letters.slice(index * preferredLength, (index + 1) * preferredLength).join(''));
  });
  for (const word of words) {
    if (line && line.length + word.length + 1 > preferredLength) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function layoutProcess(steps: readonly ProcessStep[], top: number) {
  let bottom = top;
  const rows = steps.map(step => {
    const label = wrapWords(step.label, 45);
    const caption = wrapWords(step.caption, 65);
    const y = bottom;
    const captionY = y + 34 + (label.length - 1) * 29;
    bottom = captionY + caption.length * 22 + 35;
    return { label, caption, y, captionY, icon: step.icon, tone: step.tone };
  });
  return { rows, bottom };
}
