import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { parseFigure } from '../packages/infographics/core';
import { layoutBars, layoutProcess } from '../packages/infographics/layout';
import { SpecFigure } from '../packages/infographics/figures';
import { Notebook, SketchShape } from '../packages/infographics/primitives';
import type { IconPacks } from '../packages/infographics';
import { checkThemeContrast, contrastRatio, isThemeName, parseTheme, themes } from '../packages/infographics/theme';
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

  it('renders local icons from two packs and numbers steps with unresolved icons', () => {
    function Probe({ width, height }: { width: number; height: number }) {
      return createElement('svg', { width, height, viewBox: '0 0 16 24' },
        createElement('path', { d: 'M8 3V21', stroke: 'currentColor' }));
    }
    const iconPacks = { lab: { probe: Probe } } satisfies IconPacks;
    const spec = parseFigure({ ...content, kind: 'process', steps: [
      { label: 'Store', caption: 'Save the sample.', icon: ' streamline-ultimate-color:database-1 ' },
      { label: 'Read', caption: 'Measure the probe.', icon: 'lab:probe' },
      { label: 'Check', caption: 'Verify the sample.', icon: 'lab:constructor' }
    ] });
    const markup = renderToStaticMarkup(createElement(SpecFigure, { spec, iconPacks, staticMode: true }));
    expect(markup).toContain('aria-hidden="true" data-diagram-icon="streamline-ultimate-color:database-1"');
    expect(markup).toContain('data-diagram-icon="lab:probe"');
    expect(markup).toContain('viewBox="0 0 16 24"');
    expect(markup).toContain('>3</text>');
    expect(markup).not.toContain('lab:constructor');
    expect(markup).toContain('Store. Save the sample. Read. Measure the probe. Check. Verify the sample.');
    expect(markup).toContain('Ultimate Colors icons by Streamline');
  });

  it('draws bundled Lucide icons in a step tone without a visible credit', () => {
    const spec = parseFigure({ ...content, kind: 'process', steps: [
      { label: 'Merge', caption: 'Squash into main.', icon: 'lucide:git-merge', tone: 'blue' },
      { label: 'Deploy', caption: 'Release main.', icon: 'lucide:rocket' }
    ] });
    const markup = renderToStaticMarkup(createElement(SpecFigure, { spec, staticMode: true }));
    expect(markup).toContain(`color="${themes.paper.blue}" aria-hidden="true" data-diagram-icon="lucide:git-merge"`);
    expect(markup).toContain(`color="${themes.paper.ink}" aria-hidden="true" data-diagram-icon="lucide:rocket"`);
    expect(markup).toContain('stroke="currentColor"');
    expect(markup).toContain('Lucide icons · ISC License');
    expect(markup).not.toContain('Ultimate Colors icons by Streamline');
    expect(() => parseFigure({ ...content, kind: 'process', steps: [{ label: 'Read', caption: 'Take it.', tone: 'purple' }] }))
      .toThrow('steps[0].tone must be one of ink, muted, red, blue, green');
  });

  it('swaps Streamline icons for Lucide twins in an outline theme and drops the visible credit', () => {
    const spec = parseFigure({ ...content, kind: 'process', steps: [
      { label: 'Store', caption: 'Save it.', icon: 'streamline-ultimate-color:database-1' }
    ] });
    const theme = parseTheme({ iconStyle: 'outline' });
    const markup = renderToStaticMarkup(createElement(SpecFigure, { spec, theme, staticMode: true }));
    expect(markup).toContain(`color="${themes.paper.blue}" aria-hidden="true" data-diagram-icon="streamline-ultimate-color:database-1"`);
    expect(markup).toContain('Lucide icons · ISC License');
    expect(markup).not.toContain('Ultimate Colors icons by Streamline');
    expect(() => parseTheme({ iconStyle: 'mono' })).toThrow(/iconStyle must be one of color, outline/);
  });

  it.each([null, 'database', 'https://example.com/image.svg', 'pack:icon:name', '<svg>'])(
    'rejects invalid process icon %s', icon => {
      expect(() => parseFigure({ ...content, kind: 'process', steps: [{ label: 'Read', caption: 'Take a reading.', icon }] }))
        .toThrow('steps[0].icon');
    }
  );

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

describe('custom themes', () => {
  it('completes a theme from its base and normalizes colors', () => {
    const theme = parseTheme({ extends: 'night', red: '#F96', heading: ' Inter, sans-serif ' });
    expect(theme).toEqual({ ...themes.night, red: '#ff9966', heading: 'Inter, sans-serif' });
    expect(Object.isFrozen(theme)).toBe(true);
    expect(parseTheme({})).toEqual(themes.paper);
  });

  it('rejects unknown tokens, bases, colors and unsafe font stacks', () => {
    expect(() => parseTheme([])).toThrow('Theme must be an object');
    expect(() => parseTheme({ extends: 'constructor' })).toThrow(/extends must be one of paper, night, blueprint/);
    expect(() => parseTheme({ mutd: '#000' })).toThrow(/Unknown theme token "mutd"/);
    expect(() => parseTheme({ ink: 'black' })).toThrow(/ink must be a hex color/);
    expect(() => parseTheme({ ink: '#12345' })).toThrow(/ink must be a hex color/);
    expect(() => parseTheme({ body: 'x;} body{color:red' })).toThrow(/body must be a font stack/);
    expect(() => parseTheme({ mono: '' })).toThrow(/mono must be a font stack/);
    expect(() => parseTheme({ background: 'stripes' })).toThrow(/background must be one of grid, dots, ruled, plain/);
    expect(() => parseTheme({ roughness: -1 })).toThrow(/roughness must be a number from 0 to 3/);
    expect(() => parseTheme({ strokeWidth: '2' })).toThrow(/strokeWidth must be a number from 0.5 to 4/);
  });

  it('keeps every built-in theme above the text contrast minimum', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21);
    for (const theme of Object.values(themes)) {
      expect(checkThemeContrast(theme).filter(check => !check.ok)).toEqual([]);
    }
    const failures = checkThemeContrast(parseTheme({ muted: '#cccccc' })).filter(check => !check.ok);
    expect(failures.map(({ foreground, background }) => `${foreground}/${background}`))
      .toEqual(['muted/paper', 'muted/surface', 'muted/wash', 'muted/blueWash', 'muted/redWash', 'muted/greenWash']);
  });

  it('applies background patterns and scales line weight and roughness', () => {
    const spec = parseFigure({ ...content, kind: 'process', steps: [{ label: 'Read', caption: 'Take a reading.' }] });
    const draw = (source: object) => renderToStaticMarkup(createElement(SpecFigure, { spec, theme: parseTheme(source), staticMode: true }));
    expect(draw({})).toContain('<path d="M24 0H0V24"');
    expect(draw({ background: 'dots', gridSize: 20 })).toMatch(/<pattern[^>]+width="20"[^>]*><circle/);
    expect(draw({ background: 'ruled', gridSize: 30 })).toContain('<path d="M0 29.5H30"');
    expect(draw({ background: 'plain' })).not.toContain('<pattern');
    expect(draw({})).toContain(`fill="${themes.paper.highlight}"`);
    expect(draw({ marker: 'none' })).not.toContain(themes.paper.highlight);
    expect(draw({ marker: 'underline' })).toContain(`stroke="${themes.paper.highlight}"`);
    expect(() => parseTheme({ marker: 'strike' })).toThrow(/marker must be one of highlight, underline, none/);
    expect(checkThemeContrast(parseTheme({ marker: 'underline', highlight: '#ffffff', paper: '#ffffff' }))
      .some(check => check.background === 'highlight')).toBe(false);
    expect(draw({ headingScale: 0.5 })).toContain('font-size="15"');
    expect(draw({ bodyScale: 0.5 })).not.toBe(draw({}));
    expect(draw({ strokeWidth: 3.3 })).toContain('stroke-width="3.3"');
    expect(draw({ strokeWidth: 3.3 })).not.toContain('stroke-width="1.65"');
    const clean = draw({ roughness: 0 });
    expect(clean).not.toBe(draw({}));
    expect(draw({ roughness: 0 })).toBe(clean);
  });

  it('rounds sketched rectangles', () => {
    const card = (cornerRadius?: number) => renderToStaticMarkup(createElement(Notebook, {
      title: 'Card', description: 'A card.', theme: parseTheme(cornerRadius === undefined ? {} : { cornerRadius, roughness: 0 }),
      children: createElement(SketchShape, { kind: 'rect', seed: 4, x: 10, y: 10, w: 100, h: 40 })
    }));
    expect(card(12)).not.toBe(card(0));
    expect(card(0)).toBe(card(0));
    expect(() => parseTheme({ cornerRadius: 40 })).toThrow(/cornerRadius must be a number from 0 to 32/);
  });

  it('renders a structured figure with custom tokens', () => {
    const theme = parseTheme({ paper: '#101820', surface: '#18222c', ink: '#f2efe6', heading: 'Inter, sans-serif' });
    const spec = parseFigure({ ...content, kind: 'process', steps: [{ label: 'Read', caption: 'Take a reading.' }] });
    const markup = renderToStaticMarkup(createElement(SpecFigure, { spec, theme, staticMode: true }));
    expect(markup).toContain('fill="#101820"');
    expect(markup).toContain('font-family="Inter, sans-serif"');
  });
});
