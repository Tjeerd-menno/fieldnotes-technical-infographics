const guides = [
  { id: 'guide-quickstart', title: 'Render your first figure' },
  { id: 'guide-icons', title: 'Use an icon pack' },
  { id: 'guide-motion', title: 'Animate a story' },
  { id: 'guide-export', title: 'Export a figure' }
];

const sampleSource = 'https://github.com/Tjeerd-menno/fieldnotes-technical-infographics/blob/main/examples';

function Code({ children, label }: { children: string; label: string }) {
  return <pre tabIndex={0} role="region" aria-label={label}><code>{children}</code></pre>;
}

export function AuthoringGuides({ openStudy }: { openStudy: (id: string) => void }) {
  return (
    <section id="author" aria-labelledby="author-title">
      <div className="section-head">
        <h2 id="author-title">Authoring guides</h2>
        <p>Start with structured data, add your own illustrations, and give readers a story they can step through.</p>
      </div>
      <div className="guide-layout">
        <nav className="guide-index" aria-label="Authoring guide contents">
          <ul>{guides.map(guide => <li key={guide.id}><a href={`#${guide.id}`}>{guide.title}</a></li>)}</ul>
        </nav>
        <div className="guide-articles">
          <article id="guide-quickstart" aria-labelledby="guide-quickstart-title">
            <h3 id="guide-quickstart-title">Render your first figure</h3>
            <ol>
              <li>Download the React library tarball and install it in a React 19 project. Use the downloaded filename in the command. <a href="https://github.com/Tjeerd-menno/fieldnotes-technical-infographics/releases/latest">Get the latest release</a>.</li>
              <li>Save the example below as a TSX component and render it on a page. Adjust the labels and captions to match your source.</li>
            </ol>
            <Code label="Install the Fieldnotes tarball">{'npm install ./fieldnotes-infographics-0.3.0.tgz'}</Code>
            <Code label="Complete process figure example">{`import { SpecFigure } from '@fieldnotes/infographics';
import { parseFigure } from '@fieldnotes/infographics/core';
import '@fieldnotes/infographics/fonts.css';

const spec = parseFigure({
  kind: 'process',
  id: 'log-a-reading',
  title: 'Log a reading',
  description: 'Capture a reading, then save it in the ledger.',
  steps: [
    { label: 'Capture', caption: 'Write down the reading and units.',
      icon: 'streamline-ultimate-color:notes-paper-text' },
    { label: 'Store', caption: 'Save the reading in the ledger.',
      icon: 'streamline-ultimate-color:database-1' }
  ]
});

export default function Sample() {
  return <SpecFigure spec={spec} />;
}`}</Code>
            <p>Use <code>parseFigure</code> for external JSON. For a bar chart, use <code>kind: 'bars'</code> with a <code>unit</code> and <code>data</code> entries containing a label and a finite, non-negative value.</p>
          </article>

          <article id="guide-icons" aria-labelledby="guide-icons-title">
            <h3 id="guide-icons-title">Use an icon pack</h3>
            <p>Use <code>pack:name</code> IDs in process steps or with <code>DiagramIcon</code>. The bundled <code>streamline-ultimate-color</code> pack has <code>desktop-computer-pc</code>, <code>notes-paper-text</code>, <code>alarm-bell-ring</code>, and <code>database-1</code>.</p>
            <p>For a custom pack, register a trusted React SVG component under a pack name and an icon name. Forward the dimensions and use <code>currentColor</code> for strokes or fills that should follow the theme.</p>
            <Code label="Register and render a custom icon">{`import { DiagramIcon, Label, Notebook, type IconPacks }
  from '@fieldnotes/infographics';

function Probe({ width, height }: { width: number; height: number }) {
  return <svg viewBox="0 0 24 24" width={width} height={height}
    fill="none" stroke="currentColor" strokeWidth={2}>
    <path d="M4 13h4l3-7 4 12 3-5h2" />
  </svg>;
}

const iconPacks = { lab: { probe: Probe } } satisfies IconPacks;

export function ProbeFigure() {
  return <Notebook title="Probe" description="A probe measures the signal.">
    <DiagramIcon icon="lab:probe" iconPacks={iconPacks} x={44} y={65} size={56} />
    <Label x={112} y={102}>Signal probe</Label>
  </Notebook>;
}`}</Code>
            <p>Pass the same <code>iconPacks</code> to <code>SpecFigure</code> to use <code>lab:probe</code> in JSON. Give icons nearby text labels. Use <code>{'<Footer>{streamlineIconCredit}</Footer>'}</code> in custom diagrams with bundled Streamline art so credit survives PNG export.</p>
            <p><a href="#gallery" onClick={() => openStudy('cache-aside')}>See the built-in and custom icons in Cache hit and miss ↑</a></p>
          </article>

          <article id="guide-motion" aria-labelledby="guide-motion-title">
            <h3 id="guide-motion-title">Animate a story</h3>
            <ol>
              <li>Write a <code>Story</code> with a complete text description, one caption per stage, and a <code>Graphic</code> component.</li>
              <li>Wrap each new part of the drawing in <code>Reveal</code>. Stage numbers start at zero. Use <code>Arrow</code> inside a reveal to draw a new route as it appears.</li>
              <li>Connect <code>usePlayback</code> to your figure. Keep manual steps and the complete view available with reduced motion.</li>
            </ol>
            <Code label="Play, pause, and step through a story">{`import { StoryFigure, usePlayback, type Story } from '@fieldnotes/infographics';

export function Player({ story }: { story: Story }) {
  const player = usePlayback(story.steps.length);

  return <>
    <StoryFigure story={story} stage={player.stage} />
    {story.steps.map((_, step) => <button key={step}
      aria-pressed={player.stage === step} onClick={() => player.select(step)}>
      Step {step + 1}
    </button>)}
    <button disabled={player.reduced} onClick={player.play}>Play</button>
    <button disabled={!player.playing} onClick={player.pause}>Pause</button>
    <button onClick={player.showAll}>Show all</button>
    <p>{story.steps[player.stage]}</p>
  </>;
}`}</Code>
            <p>For custom Motion effects, read <code>stage</code> and <code>staticMode</code> from <code>useSketch</code> inside <code>Graphic</code>. Use Motion’s <code>useReducedMotion</code> to show the settled geometry at the current stage.</p>
            <p><a href="#gallery" onClick={() => openStudy('snapshot-recovery')}>Try the Snapshot recovery timeline ↑</a> · <a href={`${sampleSource}/snapshot-recovery.tsx`}>Read its source</a></p>
          </article>

          <article id="guide-export" aria-labelledby="guide-export-title">
            <h3 id="guide-export-title">Export a figure</h3>
            <p>In the gallery, use the format buttons above the illustration. Each download captures the complete figure even while you’re viewing an earlier step.</p>
            <dl>
              <dt>SVG</dt><dd>Use for editable geometry and selectable text.</dd>
              <dt>PNG</dt><dd>Use for a raster image at twice the figure’s logical resolution.</dd>
              <dt>HTML</dt><dd>Use for a standalone reading copy with embedded artwork and fonts.</dd>
            </dl>
            <p>In your own app, render a complete <code>StoryFigure</code> or <code>SpecFigure</code> with <code>staticMode</code>. Pass its root SVG element to the export helper from a browser event handler.</p>
            <Code label="Download a complete SVG">{`import { exportGraphic } from '@fieldnotes/infographics/export';

export function downloadFigure(svg: SVGSVGElement) {
  return exportGraphic(svg, 'log-a-reading', 'Log a reading', 'svg');
}`}</Code>
            <p>Open the exported file offline and check labels, reading order, and any icon credits. In the Fieldnotes checkout, <code>npm run verify</code> runs the build, interaction tests, and batch exports.</p>
          </article>
        </div>
      </div>
    </section>
  );
}
