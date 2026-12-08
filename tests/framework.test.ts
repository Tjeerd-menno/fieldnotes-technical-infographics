import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { parseFigure } from '../packages/infographics/core';
import { layoutBars, layoutProcess } from '../packages/infographics/layout';
import { SpecFigure } from '../packages/infographics/figures';
import { Notebook, SketchShape } from '../packages/infographics/primitives';
import { isThemeName } from '../packages/infographics/theme';
import { stageAtProgress } from '../packages/infographics/storytelling';

const content = { id: 'samples', title: 'Probe samples', description: 'Readings at the sensor.' };

describe('declarative figures', () => {
  it('validates input and exposes chart values in the SVG text alternative', () => {
    const spec = parseFigure({
      ...content, kind: 'bars', unit: 'ms',
      data: [{ label: 'Idle', value: 0 }, { label: 'Busy', value: 3.25 }]
    });
    const markup = renderToStaticMarkup(createElement(SpecFigure, { spec, staticMode: true, stage: 0 }));
    expect(markup).toContain('Idle 0 ms Busy 3.25 ms');
    expect(markup).toContain('>Busy<');
    expect(markup).toContain('>3.25<');
  });

  it.each([-1, NaN, Infinity, '3'])(`rejects invalid bar value %s`, value => {
    expect(() => parseFigure({ ...content, kind: 'bars', unit: 'ms', data: [{ label: 'Idle', value }] }))
      .toThrow('data[0].value');
  });

  it('normalizes and validates a process before rendering', () => {
    const spec = parseFigure({
      ...content, kind: 'process',
      steps: [{ label: ' Read ', caption: 'Collect the sample.' }, { label: 'Check', caption: 'Validate the range.' }]
    });
    const markup = renderToStaticMarkup(createElement(SpecFigure, { spec, staticMode: true }));
    expect(markup).toContain('Read. Collect the sample. Check. Validate the range.');
    expect(markup).toContain('>Read<');
    expect(() => parseFigure({ ...content, kind: 'process', steps: [] })).toThrow('non-empty array');
    expect(() => parseFigure({ ...content, id: '../samples', kind: 'process' })).toThrow('lowercase');
  });

  it('reserves more space for long labels and captions', () => {
    const process = layoutProcess([
      { label: 'A deliberately long process heading '.repeat(3), caption: 'Explain what must happen in this stage. '.repeat(7) },
      { label: 'Finish', caption: 'Record the result.' }
    ], 150);
    expect(process.rows[0].label.length).toBeGreaterThan(1);
    expect(process.rows[0].caption.length).toBeGreaterThan(2);
    expect(process.rows[1].y).toBeGreaterThan(process.rows[0].captionY + 66);

    const plot = layoutBars([{ label: 'a'.repeat(120), value: 3 }], 300);
    expect(plot.rows[0].lines.join('')).toBe('a'.repeat(120));
    expect(plot.bottom).toBeGreaterThan(290);
  });
});

it('uses a zero baseline for mixed values and an all-zero dataset', () => {
  const zero = layoutBars([{ label: 'Idle', value: 0 }], 240);
  expect(zero.x(0)).toBe(0);
  expect(zero.ticks[0]).toBe(0);
  const mixed = layoutBars([{ label: 'Busy', value: 10 }], 240);
  expect([mixed.x(0), mixed.x(2.5), mixed.x(10)]).toEqual([0, 60, 240]);
});

it('produces stable pencil geometry for the same positive seed', () => {
  const render = (seed: number) => renderToStaticMarkup(createElement(Notebook, {
    title: 'Sketch', description: 'A shape.',
    children: createElement(SketchShape, { kind: 'rect', seed, x: 2, y: 3, w: 70, h: 40 })
  })).match(/aria-hidden="true"><path[^>]+/)?.[0];
  expect(render(18)).toBeDefined();
  expect(render(18)).toBe(render(18));
  expect(render(19)).not.toBe(render(18));
});

it('constrains progress endpoints and rejects inherited theme names', () => {
  expect([-1, 0, 0.25, 0.99, 1, NaN].map(point => stageAtProgress(point, 4))).toEqual([0, 0, 1, 3, 3, 0]);
  expect(isThemeName('paper')).toBe(true);
  expect(isThemeName('constructor')).toBe(false);
});
