const guides = [
  { id: 'guide-quickstart', title: 'Render your first figure' },
  { id: 'guide-icons', title: 'Use an icon pack' },
  { id: 'guide-themes', title: 'Make a custom theme' },
  { id: 'guide-motion', title: 'Animate a story' },
  { id: 'guide-export', title: 'Export a figure' },
  { id: 'guide-slidev', title: 'Present with Slidev' },
  { id: 'guide-windows-mxc', title: 'Run Codex with Windows MXC' },
  { id: 'guide-agent-prompts', title: 'Agent skill prompts' }
];

const sampleSource = 'https://github.com/Tjeerd-menno/fieldnotes-technical-infographics/blob/main/examples';
const pluginGuide = 'https://github.com/Tjeerd-menno/fieldnotes-technical-infographics/blob/main/plugins/fieldnotes/README.md';
const slidevDeck = 'https://tjeerd-menno.github.io/fieldnotes-technical-infographics/slides/';

const agentPrompts = [
  {
    title: 'Turn a runbook into an icon diagram',
    request: 'Read docs/runbooks/import.md and make a process diagram for an on-call engineer. Use an icon or labeled SVG illustration for each major component. Include the documented failure and retry paths, and flag any missing transition in the notes. Deliver an editable SVG and a text alternative that describes the sequence.'
  },
  {
    title: 'Animate an architecture walkthrough',
    request: 'Read docs/architecture.md and trace the request path for a new contributor. Make a Fieldnotes story that uses Motion to follow each documented hop, with a caption for each stage. Include manual steps, a reduced-motion view, and a complete static SVG.'
  },
  {
    title: 'Illustrate results from structured data',
    request: 'Read results.json and compare the reported build times for the build team. Make a bar figure with a zero baseline, labeled units, and a note on any reported sample sizes or uncertainty. Deliver the editable figure spec, a rendered SVG, and a short description of the main result.'
  },
  {
    title: 'Review and refine an existing figure',
    request: 'Review src/figures/snapshot-recovery.tsx against docs/recovery.md. Improve labels and spacing using the project\'s theme, and check that the text alternative explains each outcome. Exercise the figure at mobile width and export SVG and PNG. Report which checks you ran and what changed.'
  },
  {
    title: 'Create a Slidev presentation',
    request: 'Turn docs/architecture.md into a short Slidev talk for new engineers. Use the Fieldnotes Slidev starter and illustrate the most important request path with labeled icons. Reveal each hop on a presenter click, add speaker notes with source references, and verify that the final PDF includes the complete route.'
  }
];

function Code({ children, label }: { children: string; label: string }) {
  return <pre tabIndex={0} role="region" aria-label={label}><code>{children}</code></pre>;
}

export function AuthoringGuides({ openStudy }: { openStudy: (id: string) => void }) {
  return (
    <section id="author" aria-labelledby="author-title">
      <div className="section-head">
        <h2 id="author-title">Authoring guides</h2>
        <p>Short recipes with code you can paste. The first one gets a figure on screen in two steps.</p>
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
            <Code label="Install the Fieldnotes tarball">{'npm install ./fieldnotes-infographics-0.4.1.tgz'}</Code>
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
            <p>The bundled <code>lucide</code> pack has {59} outline icons from <a href="https://lucide.dev">Lucide</a>, such as <code>lucide:git-pull-request</code>, <code>lucide:server</code> and <code>lucide:shield-check</code>. They draw in the theme’s colors. Set a process step’s <code>tone</code> to <code>green</code>, <code>blue</code>, <code>red</code>, <code>muted</code> or <code>ink</code> to color its icon.</p>
            <Code label="A process step with a colored Lucide icon">{`{ "label": "Review", "caption": "A reviewer reads the diff.",
  "icon": "lucide:eye", "tone": "blue" }`}</Code>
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
            <p>Pass the same <code>iconPacks</code> to <code>SpecFigure</code> to use <code>lab:probe</code> in JSON. Give icons nearby text labels. Use <code>{'<StreamlineCredit />'}</code> in custom diagrams with bundled Streamline art so credit survives PNG export. A theme with <code>iconStyle: 'outline'</code> swaps that art for Lucide outlines in theme colors.</p>
            <p><a href="#gallery" onClick={() => openStudy('cache-aside')}>See the built-in and custom icons in Cache hit and miss ↑</a></p>
          </article>

          <article id="guide-themes" aria-labelledby="guide-themes-title">
            <h3 id="guide-themes-title">Make a custom theme</h3>
            <p>Start from a built-in theme and override the colors, fonts, paper, or line style you want to change. Choose <strong>Dusk</strong>, <strong>Drafting</strong> or <strong>Circuit</strong> (custom) in the Paper menu above to see an example applied to every study.</p>
            <Code label="A custom theme file">{`{
  "extends": "night",
  "paper": "#1c1f2e",
  "surface": "#242838",
  "red": "#ffa48f",
  "background": "dots",
  "roughness": 0.4
}`}</Code>
            <p>A theme can set <code>paper</code>, <code>surface</code>, <code>ink</code>, <code>muted</code>, <code>grid</code>, <code>rule</code>, the <code>red</code>, <code>blue</code> and <code>green</code> accents, the <code>highlight</code> marker, four washes, and the <code>heading</code>, <code>body</code>, <code>ui</code> and <code>mono</code> font stacks. Colors are hex values. Unknown keys are rejected.</p>
            <p>Set <code>marker</code> to <code>highlight</code>, <code>underline</code> or <code>none</code> to choose how headings are emphasized. For the paper, set <code>background</code> to <code>grid</code>, <code>dots</code>, <code>ruled</code> or <code>plain</code>, and <code>gridSize</code> for its spacing. For lines, <code>strokeWidth</code> sets the weight, <code>roughness</code> the pencil wobble (0 draws straight lines), <code>hatchGap</code> the hatch spacing, and <code>cornerRadius</code> rounds cards. With a wider font, lower <code>headingScale</code> or <code>bodyScale</code> until labels fit. Icons drawn with <code>currentColor</code> follow the theme’s ink. The bundled Streamline icons keep their own colors.</p>
            <Code label="Check a theme and render with it">{`npm exec -- fieldnotes theme brand.json
npm exec -- fieldnotes render release.json --theme brand.json`}</Code>
            <p>The check measures every text color against the backgrounds it appears on and fails below 4.5:1. In React, pass the JSON through <code>parseTheme</code> and give the result to a figure’s <code>theme</code> prop. Exports embed Caveat and Newsreader only, so other fonts render where they’re installed.</p>
            <p><a href={`${sampleSource}/themes/dusk.json`}>Read the Dusk theme</a> · <a href={`${sampleSource}/themes/drafting.json`}>Read the Drafting theme</a> · <a href={`${sampleSource}/themes/circuit.json`}>Read the Circuit theme</a></p>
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
            <p>For custom Motion effects, read <code>stage</code> and <code>staticMode</code> from <code>useSketch</code> inside <code>Graphic</code>. Use Motion's <code>useReducedMotion</code> to show the settled geometry at the current stage.</p>
            <p><a href="#gallery" onClick={() => openStudy('snapshot-recovery')}>Try the Snapshot recovery timeline ↑</a> · <a href={`${sampleSource}/snapshot-recovery.tsx`}>Read its source</a></p>
          </article>

          <article id="guide-export" aria-labelledby="guide-export-title">
            <h3 id="guide-export-title">Export a figure</h3>
            <p>In the gallery, use the format buttons above the illustration. Each download captures the complete figure even while you're viewing an earlier step.</p>
            <dl>
              <dt>SVG</dt><dd>Use for editable geometry and selectable text.</dd>
              <dt>PNG</dt><dd>Use for a raster image at twice the figure's logical resolution.</dd>
              <dt>HTML</dt><dd>Use for a standalone reading copy with embedded artwork and fonts.</dd>
            </dl>
            <p>In your own app, render a complete <code>StoryFigure</code> or <code>SpecFigure</code> with <code>staticMode</code>. Pass its root SVG element to the export helper from a browser event handler.</p>
            <Code label="Download a complete SVG">{`import { exportGraphic } from '@fieldnotes/infographics/export';

export function downloadFigure(svg: SVGSVGElement) {
  return exportGraphic(svg, 'log-a-reading', 'Log a reading', 'svg');
}`}</Code>
            <p>Open the exported file offline and check labels, reading order, and any icon credits. In the Fieldnotes checkout, <code>npm run verify</code> runs the build, interaction tests, and batch exports.</p>
          </article>

          <article id="guide-slidev" aria-labelledby="guide-slidev-title">
            <h3 id="guide-slidev-title">Present with Slidev</h3>
            <p>Read the <a href="./examples/slidev/temperature-probe/README.md">temperature-probe manual</a>, open its <a href="./examples/slidev/temperature-probe/figure.svg">SVG figure</a>, or advance through the <a href="./slides/temperature-probe/">temperature-probe slide</a>.</p>
            <p><a href={slidevDeck}>Open the annotated example deck</a> · <a href={`${slidevDeck}fieldnotes-async-requests.pdf`}>Download the PDF handout</a> · <a href={`${sampleSource}/slidev`}>Get the starter and instructions</a></p>
            <ol>
              <li>Write the talk and speaker notes in <code>slides.md</code>. Compose the technical plate in a Fieldnotes React component.</li>
              <li>Embed it with <code>ReactFigure.vue</code>. Pass <code>$clicks</code> as the stage and set the slide's <code>clicks</code> count to the final stage index.</li>
              <li>Advance and rewind in presenter view, then run <code>npm run export</code> for a PDF of the complete slides. Add <code>-- --with-clicks</code> to include each intermediate state.</li>
            </ol>
            <p>For a static slide, an exported SVG in a Markdown image with descriptive alt text is enough.</p>
            <p><a href="#guide-windows-mxc">Run Codex with Windows MXC</a> if the default sandbox reports a package-identity error.</p>
          </article>

          <article id="guide-windows-mxc" aria-labelledby="guide-windows-mxc-title">
            <h3 id="guide-windows-mxc-title">Run Codex with Windows MXC</h3>
            <p>If Codex CLI reports <code>registered Core process has no package identity</code>, launch it from your project in PowerShell with the Microsoft Execution Containers (MXC) backend. That picks MXC for the new session and keeps the <code>workspace-write</code> sandbox on.</p>
            <Code label="Start sandboxed Codex with MXC">{'codex -c windows.sandbox=mxc --sandbox workspace-write'}</Code>
            <p>The automated test piped its prompt on standard input in the extracted Slidev starter.</p>
            <Code label="Exact MXC verification command">{'codex -c windows.sandbox=mxc -a never exec --ephemeral --skip-git-repo-check -s workspace-write --color never --json -'}</Code>
            <p>On the tested Windows host, MXC allowed a write inside the workspace and denied a write to a sibling folder with <code>EPERM</code>. In one run, Codex CLI 0.174.0 loaded the Fieldnotes v0.4.0 <code>technical-infographics</code> skill, authored a three-slide deck and SVG figure, and passed <code>npm run check</code> and <code>npm run build</code>. Codex served the deck locally and verified both click reveals, rewind, and reduced motion in Chromium with zero page errors. It also exported the three-page PDF.</p>
            <p>MXC requires a compatible Windows 11 build and permission under the device's managed policy. <a href="https://learn.chatgpt.com/docs/windows/windows-sandbox#mxc-compatibility">OpenAI's MXC compatibility guide</a> · <a href={`${pluginGuide}#windows-mxc-workaround`}>Fieldnotes plugin install guide</a></p>
          </article>

          <article id="guide-agent-prompts" aria-labelledby="guide-agent-prompts-title">
            <h3 id="guide-agent-prompts-title">Agent skill prompts</h3>
            <p>Install the Fieldnotes plugin in Claude Code, Codex, or GitHub Copilot. Paste a prompt into a new agent session and replace the example paths with your own files. <a href={pluginGuide}>Plugin installation guide</a></p>
            {agentPrompts.map(({ title, request }) => (
              <section key={title} className="agent-prompt">
                <h4>{title}</h4>
                <blockquote>Use the Fieldnotes technical-infographics skill. {request}</blockquote>
              </section>
            ))}
          </article>
        </div>
      </div>
    </section>
  );
}
