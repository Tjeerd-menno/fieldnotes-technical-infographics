import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { motion, MotionConfig, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react';
import {
  parseTheme, StoryFigure, stageAtProgress, themes, usePlayback, type Story, type Theme
} from '../../packages/infographics';
import dusk from '../../examples/themes/dusk.json';
import drafting from '../../examples/themes/drafting.json';
import circuit from '../../examples/themes/circuit.json';
import { exportGraphic, type ExportFormat } from '../../packages/infographics/export';
import { projectionStories, stories, type GalleryStory } from '../../examples/stories';
import { AuthoringGuides } from './AuthoringGuides';
import { CliThemeDrillDown, cliThemeDrillDownId } from './CliThemeDrillDown';
import { ReplayPlate } from './ReplayPlate';
import { ProjectionsIntro, ProjectionsGuide } from './ProjectionsGuide';
import '../../packages/infographics/fonts.css';
import './styles.css';

const repository = 'https://github.com/Tjeerd-menno/fieldnotes-technical-infographics';
const formats = ['svg', 'png', 'html'] as const;
// Built-in themes, then custom themes loaded from JSON the same way an author would.
const galleryThemes: Record<string, { label: string; theme: Theme }> = {
  paper: { label: 'Warm paper', theme: themes.paper },
  night: { label: 'Night ink', theme: themes.night },
  blueprint: { label: 'Blueprint', theme: themes.blueprint },
  dusk: { label: 'Dusk (custom)', theme: parseTheme(dusk) },
  drafting: { label: 'Drafting (custom)', theme: parseTheme(drafting) },
  circuit: { label: 'Circuit (custom)', theme: parseTheme(circuit) }
};
const isGalleryTheme = (value: unknown): value is string =>
  typeof value === 'string' && Object.hasOwn(galleryThemes, value);

function FigureFrame({ story, theme, stage }: { story: Story; theme: Theme; stage: number }) {
  return (
    <div className="figure-frame" tabIndex={0} role="region" aria-label={`${story.title} illustration`}>
      <StoryFigure story={story} theme={theme} stage={stage} />
    </div>
  );
}

function StoryCard({ story, theme }: { story: GalleryStory; theme: Theme }) {
  const playback = usePlayback(story.steps.length);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  async function save(format: ExportFormat) {
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const svg = exportRef.current?.querySelector<SVGSVGElement>('svg[data-notebook]');
      if (!svg) throw new Error('Export source missing');
      await exportGraphic(svg, story.id, story.title, format);
      setStatus(`${format.toUpperCase()} download prepared.`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Export failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="story" data-story={story.id} aria-label={story.title}>
      <div className="plate-bar">
        <h3>{story.title}</h3>
        <div className="exports" role="group" aria-label={`Export ${story.title}`}>
          {formats.map(format => (
            <button type="button" key={format} disabled={busy} onClick={() => void save(format)}>{format.toUpperCase()} ↓</button>
          ))}
        </div>
      </div>
      <FigureFrame story={story} theme={theme} stage={playback.stage} />
      <p className="pan-hint">Scroll the illustration sideways to read every label.</p>
      <div className="story-controls">
        <div className="steps" role="group" aria-label={`Steps for ${story.title}`}>
          {story.steps.map((_, index) => (
            <button key={index} aria-pressed={index === playback.stage} aria-label={`Step ${index + 1}`}
              onClick={() => playback.select(index)}>{String(index + 1).padStart(2, '0')}</button>
          ))}
        </div>
        <div className="play-group">
          <button className="play" disabled={playback.reduced || story.steps.length < 2}
            onClick={playback.playing ? playback.pause : playback.play}>
            {playback.playing ? 'Pause' : <><span aria-hidden="true">▷ </span>Play story</>}
          </button>
          <button onClick={playback.showAll}>Show all</button>
        </div>
      </div>
      <p className="step-caption" aria-live={playback.playing ? 'off' : 'polite'}>{story.steps[playback.stage]}</p>
      {story.id === 'cli-custom-themes' && (
        <p className="story-drill-link"><a href={`#${cliThemeDrillDownId}`}>Explore the CLI theme change</a></p>
      )}
      <details className="transcript">
        <summary>Read the figure</summary>
        <p>{story.description}</p>
        <ol>{story.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
        {story.source && <p><a href={story.source.url}>{story.source.title}</a></p>}
      </details>
      <p className="sr-only" role="status">{status}</p>
      {error && <p role="alert">{error}</p>}
      <div hidden ref={exportRef} data-static-export={story.id}>
        <StoryFigure story={story} theme={theme} staticMode />
      </div>
    </article>
  );
}

function AnimatedScrollStudy({ story, theme }: { story: Story; theme: Theme }) {
  const ref = useRef<HTMLElement>(null);
  const [stage, setStage] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  useMotionValueEvent(scrollYProgress, 'change', progress => {
    setStage(stageAtProgress(progress, story.steps.length));
  });

  return (
    <section className="scroll-story" ref={ref} aria-label="Scroll-driven event sourcing">
      <div className="sticky-story">
        <div className="plate-bar">
          <span className="meta">Scroll to advance</span>
          <span className="meta">Step {stage + 1} / {story.steps.length}</span>
        </div>
        <div className="scroll-meter" aria-hidden="true"><motion.div style={{ scaleX: scrollYProgress }} /></div>
        <FigureFrame story={story} theme={theme} stage={stage} />
        <p className="step-caption">{story.steps[stage]}</p>
        <a href="#author">Skip to authoring ↓</a>
      </div>
    </section>
  );
}

function ScrollStudy({ theme }: { theme: Theme }) {
  const story = stories[0];
  const reduced = useReducedMotion();
  return reduced ? (
    <section className="sticky-story static-story" aria-label="Event sourcing overview">
      <div className="plate-bar"><span className="meta">Static view</span></div>
      <FigureFrame story={story} theme={theme} stage={story.steps.length - 1} />
      <p className="step-caption">{story.description}</p>
    </section>
  ) : <AnimatedScrollStudy story={story} theme={theme} />;
}

function StudyCollection({ entries, story, select, theme }: {
  entries: readonly GalleryStory[]; story: GalleryStory; select: (id: string) => void; theme: Theme
}) {
  return (
    <div className="notebook-layout">
      <nav className="study-index" aria-label="Field study index">
        <ul>
          {entries.map(entry => (
            <li key={entry.id}>
              <button data-study-id={entry.id} aria-pressed={entry.id === story.id} onClick={() => select(entry.id)}>
                <span className="index-number">{entry.number}</span>
                <span><span className="index-title">{entry.title}</span><span className="index-kind">{entry.kind}</span></span>
                <span className="index-arrow" aria-hidden="true">↗</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <StoryCard key={story.id} story={story} theme={theme} />
    </div>
  );
}

function App({ projections }: { projections: boolean }) {
  const [themeName, setThemeName] = useState(() => {
    try {
      const value = localStorage.getItem('fieldnotes-theme');
      return isGalleryTheme(value) ? value : 'paper';
    } catch {
      return 'paper';
    }
  });
  const entries = projections ? projectionStories : stories;
  const [selected, setSelected] = useState(entries[0].id);
  const story = entries.find(candidate => candidate.id === selected) ?? entries[0];
  const home = projections ? '../' : './';
  const { theme } = galleryThemes[themeName];
  const themeStyles = Object.fromEntries(
    Object.entries(theme).map(([key, value]) => [`--${key}`, value])
  ) as CSSProperties;

  useEffect(() => {
    const target = document.getElementById(window.location.hash.slice(1));
    target?.scrollIntoView({ behavior: 'instant' });
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = themeName;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme.paper);
    try {
      localStorage.setItem('fieldnotes-theme', themeName);
    } catch {
      // The selected theme still works when storage is disabled.
    }
  }, [themeName, theme.paper]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="app" style={themeStyles} id="top">
        <a className="skip" href={projections ? '#comparisons' : '#gallery'}>Skip to {projections ? 'comparisons' : 'field studies'}</a>
        <header className="masthead shell">
          <a href={projections ? '../index.html' : '#top'} className="wordmark">Fieldnotes<span>.</span></a>
          <nav aria-label="Main navigation">
            {projections ? (
              <>
                <a href="../index.html#gallery">Field studies</a>
                <a href="#top" aria-current="page">GitHub Projections</a>
                <a href="#projections-guide">Projections guide</a>
              </>
            ) : (
              <>
                <a href="#gallery">Field studies</a>
                <a href="./projections/index.html">GitHub Projections</a>
                <a href="#scroll">Scroll story</a>
                <a href="#author">Guides</a>
              </>
            )}
          </nav>
          <label className="theme">
            <span>Paper</span>
            <select aria-label="Theme" value={themeName} onChange={event => {
              const value = event.currentTarget.value;
              if (isGalleryTheme(value)) setThemeName(value);
            }}>
              {Object.entries(galleryThemes).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </header>
        <main className="shell">
          {projections ? (
            <>
              <ProjectionsIntro />
              <section id="comparisons" aria-labelledby="comparisons-title">
                <div className="section-head">
                  <h2 id="comparisons-title">Saved comparisons</h2>
                  <p>Pick a change to replay. Open the transcript for the source revisions, or download the complete figure.</p>
                </div>
                <StudyCollection entries={entries} story={story} select={setSelected} theme={theme} />
              </section>
              <CliThemeDrillDown theme={theme} />
              <ProjectionsGuide />
            </>
          ) : (
            <>
              <section aria-labelledby="page-title" className="hero">
                <div className="hero-text">
                  <p className="meta">Technical infographics as code</p>
                  <h1 id="page-title">Fieldnotes<br /><em>for how systems work.</em></h1>
                  <p className="hero-description">Annotated drawings of how technical systems behave, plus the React and SVG toolkit that drew them.</p>
                  <div className="hero-links">
                    <a className="primary-link" href="#gallery">Browse field studies <span aria-hidden="true">↓</span></a>
                    <a href="#author">Start authoring <span aria-hidden="true">↗</span></a>
                  </div>
                </div>
                <figure className="hero-plate">
                  <ReplayPlate theme={theme} />
                  <figcaption>Event sourcing · Rebuilding a view from recorded events</figcaption>
                </figure>
              </section>

              <section id="gallery" aria-labelledby="gallery-title">
                <div className="section-head">
                  <h2 id="gallery-title">Field studies</h2>
                  <p>Pick a study. Step through it, read the transcript, or download the whole figure.</p>
                </div>
                <StudyCollection entries={entries} story={story} select={setSelected} theme={theme} />
                <p className="story-drill-link" id={cliThemeDrillDownId}>
                  <a href="./projections/index.html">Explore workflow and code changes in GitHub Projections</a>
                  {' · '}<a href={`./projections/index.html#${cliThemeDrillDownId}`}>CLI theme drill-down</a>
                </p>
              </section>

              <section id="scroll" aria-labelledby="scroll-title">
                <div className="section-head">
                  <h2 id="scroll-title">One event at a time</h2>
                  <p>Follow an order from its first command to the view it builds.</p>
                </div>
                <ScrollStudy theme={theme} />
              </section>

              <AuthoringGuides openStudy={setSelected} />
            </>
          )}
        </main>
        <footer className="site-footer shell">
          <a href="#top" className="wordmark">Fieldnotes<span>.</span></a>
          <div>
            <a href={`${home}about/`}>About</a>
            <a href={`${home}contact/`}>Contact</a>
            <a href={`${home}privacy/`}>Privacy</a>
            <a href={repository}>Source on GitHub ↗</a>
            <a href="https://microsoft.github.io/FreeHand/">Freehand inspiration ↗</a>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}

const root = document.getElementById('root');
if (!root) throw new Error('Gallery root is missing');
createRoot(root).render(<App projections={root.dataset.page === 'projections'} />);
