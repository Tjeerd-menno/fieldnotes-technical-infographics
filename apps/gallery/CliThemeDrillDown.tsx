import { useEffect, useRef, useState } from 'react';
import { useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react';
import { Arrow, Label, Notebook, Panel, StoryFigure, drawing, useSketch, type Theme } from '../../packages/infographics';
import { exportGraphic } from '../../packages/infographics/export';
import { cliCustomThemes } from '../../examples/cli-import-studies';
import patch from '../../examples/cli-custom-themes.patch.json';

export const cliThemeDrillDownId = 'cli-theme-drill-down';
const title = 'How the CLI gained custom themes';
const chapters = [
  { button: 'Full graph', heading: 'The CLI’s local imports' },
  { button: 'New import', heading: 'The new theme dependency' },
  { button: 'Code diff', heading: 'The patch behind the arrow' }
] as const;
const patchLines = patch.slice(0, -1).split('\n').map(line => ({
  line,
  kind: line.startsWith('+') && !line.startsWith('+++') ? 'added'
    : line.startsWith('-') && !line.startsWith('---') ? 'removed'
      : line.startsWith(' ') ? 'context' : 'header'
}));

function ThemeImport() {
  const { theme } = useSketch();
  return (
    <g data-theme-import-detail="">
      <Panel x={44} y={34} w={220} h={82} seed={2101} title="fieldnotes.mjs" lines={['CLI entry point']} />
      <Arrow from={[275, 76]} to={[405, 76]} seed={2102} color={theme.green} label="imports" />
      <Panel x={416} y={34} w={220} h={82} seed={2104} title="theme-input.mjs" lines={['New module']}
        fill={theme.greenWash} stroke={theme.green} />
    </g>
  );
}

function DrillDownExport({ theme }: { theme: Theme }) {
  const focusTop = cliCustomThemes.height;
  const patchTop = focusTop + 225;
  const lineHeight = 17;
  const patchBottom = patchTop + patchLines.length * lineHeight;
  return (
    <Notebook title={title} theme={theme} height={patchBottom + 76} staticMode
      description={`${cliCustomThemes.description} The exact Git patch for bin/fieldnotes.mjs and bin/theme-input.mjs follows.\n${patch}`}>
      <cliCustomThemes.Graphic />
      <Label x={44} y={focusTop} size={34} hand weight={700}>{chapters[1].heading}</Label>
      <g transform={`translate(0 ${focusTop + 5})`}><ThemeImport /></g>
      <Label x={44} y={patchTop - 18} size={34} hand weight={700}>{chapters[2].heading}</Label>
      <rect x={44} y={patchTop} width={drawing.width - 88} height={patchBottom - patchTop} fill={theme.surface} />
      <g fontFamily={theme.mono} fontSize={10.5} fill={theme.ink} style={{ whiteSpace: 'pre' }}>
        {patchLines.map(({ line, kind }, index) => {
          const y = patchTop + index * lineHeight;
          const wash = kind === 'added' ? theme.greenWash : kind === 'removed' ? theme.redWash : undefined;
          return (
            <g key={index}>
              {wash && <rect x={44} y={y} width={drawing.width - 88} height={lineHeight} fill={wash} />}
              <text data-patch-line="" x={54} y={y + 12} fill={kind === 'header' ? theme.muted : undefined}>{line}</text>
            </g>
          );
        })}
      </g>
    </Notebook>
  );
}

export function CliThemeDrillDown({ theme }: { theme: Theme }) {
  const [active, setActive] = useState(0);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const toolbar = useRef<HTMLDivElement>(null);
  const sections = useRef<(HTMLElement | null)[]>([]);
  const exportRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollY } = useScroll();
  const chapterOffset = () => (toolbar.current?.offsetHeight ?? 0) + 24;

  function updateActive() {
    const offset = chapterOffset() + 1;
    let activeIndex = 0;
    sections.current.forEach((section, index) => {
      if (section && section.getBoundingClientRect().top <= offset) activeIndex = index;
    });
    setActive(activeIndex);
  }

  useMotionValueEvent(scrollY, 'change', updateActive);
  useEffect(() => {
    updateActive();
    window.addEventListener('resize', updateActive);
    return () => window.removeEventListener('resize', updateActive);
  }, []);

  function jumpTo(index: number) {
    const section = sections.current[index];
    if (!section) return;
    window.scrollTo({
      top: window.scrollY + section.getBoundingClientRect().top - chapterOffset(),
      behavior: reduced ? 'instant' : 'smooth'
    });
  }

  async function saveSvg() {
    setStatus('');
    setError('');
    try {
      const svg = exportRef.current?.querySelector<SVGSVGElement>('svg[data-notebook]');
      if (!svg) throw new Error('Export source missing');
      await exportGraphic(svg, cliThemeDrillDownId, title, 'svg');
      setStatus('SVG download prepared.');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'SVG export failed');
    }
  }

  return (
    <section id={cliThemeDrillDownId} className="cli-drill" aria-labelledby="cli-drill-title">
      <div className="section-head">
        <h2 id="cli-drill-title">{title}</h2>
        <p>Follow one new import from the module graph to the Git patch. <a href={cliCustomThemes.source.url}>Compare on GitHub</a></p>
      </div>
      <div className="cli-drill-body">
        <div className="cli-drill-toolbar" ref={toolbar}>
          <div className="steps" role="group" aria-label="CLI drill-down steps">
            {chapters.map(({ button }, index) => (
              <button type="button" key={button} aria-current={index === active ? 'step' : undefined}
                aria-controls={`cli-drill-step-${index}`} onClick={() => jumpTo(index)}>{button}</button>
            ))}
          </div>
          <div className="exports"><button type="button" onClick={() => void saveSvg()}>Export SVG</button></div>
          <span className="sr-only" role="status">{status}</span>
          {error && <p role="alert">{error}</p>}
        </div>
        {chapters.map(({ heading }, index) => (
          <section className="cli-drill-chapter" key={heading} id={`cli-drill-step-${index}`}
            aria-labelledby={`cli-drill-heading-${index}`} ref={node => { sections.current[index] = node; }}>
            <h3 id={`cli-drill-heading-${index}`}>{heading}</h3>
            {index === 0 && (
              <>
                <p>The graph shows all six CLI modules after the change. Green marks the added module and its incoming import.</p>
                <div className="figure-frame" tabIndex={0} role="region" aria-label="Full CLI import graph">
                  <StoryFigure story={cliCustomThemes} theme={theme} staticMode />
                </div>
                <p className="pan-hint">Scroll the illustration sideways to read every label.</p>
              </>
            )}
            {index === 1 && (
              <>
                <p><code>fieldnotes.mjs</code> imports <code>theme-input.mjs</code> to load built-in themes or theme files and check text contrast.</p>
                <div className="figure-frame cli-drill-import" tabIndex={0} role="region" aria-label="Added CLI import">
                  <Notebook title="fieldnotes.mjs imports theme-input.mjs"
                    description="The CLI entry point imports the new theme-input.mjs module." theme={theme} width={680} height={150} staticMode>
                    <ThemeImport />
                  </Notebook>
                </div>
              </>
            )}
            {index === 2 && (
              <>
                <p>The exact Git diff for <code>bin/fieldnotes.mjs</code> and <code>bin/theme-input.mjs</code>.</p>
                <pre tabIndex={0} aria-label="Git diff for the CLI theme import"><code>{patchLines.map(({ line, kind }, lineIndex) => (
                  <span key={lineIndex} data-diff-kind={kind}>{line}{'\n'}</span>
                ))}</code></pre>
              </>
            )}
          </section>
        ))}
      </div>
      <div hidden ref={exportRef}><DrillDownExport theme={theme} /></div>
    </section>
  );
}
