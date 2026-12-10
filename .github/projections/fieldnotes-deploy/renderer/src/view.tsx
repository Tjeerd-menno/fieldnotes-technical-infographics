import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { readRendererFragment } from '@githubnext/projections-sdk/renderer';
import { createGraphTransition, diffModel, formatValue, scheduleSteps, type DiffModel } from '@githubnext/projections-sdk/kit';
import { useDrawnPart, usePaintGate, type RendererProps, type ViewOptions } from '@githubnext/projections-sdk/kit/react';
import { embeddedFontCss, serializeSvg } from '../../../../../packages/infographics/export';
import { themes } from '../../../../../packages/infographics/theme';
import { ProjectionFigure, type Transition } from './figure';
import './view.css';

export const options = {
  uncheckedSurfaces: { '.fieldnotes-plate svg :is(path, rect, text, tspan)': 'Fieldnotes draws a self-contained SVG with its own theme and seeded geometry.' }
} satisfies ViewOptions;

type Props = RendererProps<'dag/v0' | 'graph/v0'>;
const StaticProjectionFigure = memo(ProjectionFigure);

function describeGraph(data: DiffModel, comparison: boolean, moduleImports: boolean) {
  const label = (id: string) => data.entity(id)?.entity.label ?? id;
  const nodes = data.entities.map(({ entity, change, fields }) => {
    const status = comparison && change !== 'unchanged' ? `${change} ` : '';
    const updated = fields.length ? ` (${fields.map(field => field.key).join(', ')})` : '';
    const condition = typeof entity.data?.if === 'string' ? `, if ${entity.data.if}` : '';
    return `${status}${entity.label}${updated}${condition}`;
  });
  const edges = data.relationships.map(({ from, to, change, relationship }) => {
    const status = comparison && change !== 'unchanged' ? ` (${change})` : '';
    if (moduleImports) return `${label(from)} imports ${label(to)}${status}`;
    return relationship.kind === 'triggers' ? `${label(from)} triggers ${label(to)}${status}`
      : `${label(to)} waits for ${label(from)}${status}`;
  });
  return [moduleImports ? 'Local source module imports' : 'GitHub Actions workflow declarations',
    nodes.join('; '), edges.join('; ')].filter(Boolean).join('. ') + '.';
}

function ChangeDetails({ data }: { data: DiffModel }) {
  const items = data.entities.filter(row => row.fields.length);
  if (!items.length) return null;
  return (
    <details className="fieldnotes-details">
      <summary>Changed fields</summary>
      {items.map(({ id, entity, fields }) => <section key={id}>
        <h3>{entity.label}</h3>
        <dl>{fields.map(field => <div key={`${field.source}:${field.key}`}>
          <dt><code>{field.key}</code></dt>
          <dd><del>{field.before === undefined ? 'Absent' : formatValue(field.before)}</del></dd>
          <dd><ins>{field.after === undefined ? 'Absent' : formatValue(field.after)}</ins></dd>
        </div>)}</dl>
      </section>)}
    </details>
  );
}

export function View(props: Props) {
  const { model, init, direction, diff, progress, comparing, colorMode, emphasis, selectedId } = props;
  const title = init.projection.title;
  const extraction = init.mode === 'comparison' ? init.after : init.extraction;
  const moduleImports = extraction.schema === 'graph/v0';
  const filename = moduleImports ? 'fieldnotes-cli-imports.svg' : 'fieldnotes-workflow.svg';
  const theme = colorMode === 'dark' ? themes.night : themes.paper;
  const data = useMemo(() => diffModel(model), [model]);
  const description = useMemo(() => describeGraph(data, comparing, moduleImports), [data, comparing, moduleImports]);
  const layout = useMemo(() => {
    const widths = new Map(model.entities.map(row => [row.id, 212]));
    const grow = new Map(model.entities.map(row => [row.id,
      moduleImports && Math.max(row.before?.label.length ?? 0, row.after?.label.length ?? 0) <= 22 ? 30 : 45]));
    const settings = {
      orientation: 'horizontal', widths, grow, footer: false, ...(diff ? { diffOnly: {} } : {})
    } as const;
    const forward = createGraphTransition(model, diff ? [] : scheduleSteps(model, 1), settings);
    const reverse = !diff && model.reverse === 'explicit'
      ? createGraphTransition(model, scheduleSteps(model, -1), settings) : forward;
    return Promise.all([forward, reverse]);
  }, [model, diff, moduleImports]);
  const [result, setResult] = useState<{ layout: typeof layout; transitions?: [Transition, Transition]; error?: string }>();
  useEffect(() => {
    let active = true;
    layout.then(
      transitions => { if (active) setResult({ layout, transitions }); },
      error => { if (active) setResult({ layout, error: error instanceof Error ? error.message : String(error) }); }
    );
    return () => { active = false; };
  }, [layout]);
  const ready = result?.layout === layout ? result : undefined;
  const transition = ready?.transitions?.[direction === -1 ? 1 : 0];
  const frame = transition && (diff ? transition.diff : transition(progress));
  usePaintGate(Boolean(ready));
  const drawn = frame ? [...frame.nodes, ...frame.edges] : [];
  useDrawnPart({ items: drawn.length, changes: drawn.filter(item => item.status !== 'unchanged').length });

  const [exportOpen, setExportOpen] = useState(false);
  const [svg, setSvg] = useState('');
  const [hostDownload, setHostDownload] = useState(false);
  const staticPlate = useRef<HTMLDivElement>(null);
  const source = useRef<HTMLTextAreaElement>(null);
  const exportButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const fragment = readRendererFragment(window.location.hash);
    if (!fragment || fragment.hostOrigin === 'null') return;
    let challenge: string | undefined;
    function respond(event: MessageEvent) {
      if (event.source !== window.parent || event.origin !== fragment?.hostOrigin) return;
      const message = event.data;
      if (!message) return;
      if (message.type === 'fieldnotes-svg-probe' && typeof message.challenge === 'string') {
        challenge = message.challenge;
        setHostDownload(true);
        window.parent.postMessage({ type: 'fieldnotes-svg-ready', challenge }, event.origin);
      }
      if (message.type === 'fieldnotes-svg-request' && challenge && message.challenge === challenge
        && typeof message.request === 'string') {
        const element = staticPlate.current?.querySelector('svg');
        window.parent.postMessage({ type: 'fieldnotes-svg-result', challenge, request: message.request,
          filename, svg: element ? serializeSvg(element) : undefined }, event.origin);
      }
    }
    window.addEventListener('message', respond);
    return () => window.removeEventListener('message', respond);
  }, [filename]);
  useEffect(() => {
    const element = staticPlate.current?.querySelector('svg');
    if (exportOpen && element) setSvg(serializeSvg(element));
  }, [exportOpen, transition, theme]);
  useEffect(() => {
    if (exportOpen && svg) {
      source.current?.focus();
      source.current?.select();
    }
  }, [exportOpen, svg]);

  if (ready?.error) return <p role="alert">Could not lay out the graph. {ready.error}</p>;
  if (!transition || !frame) return <p role="status">Laying out the graph…</p>;

  const width = Math.ceil(Math.max(640, transition.diff.width + 88, ...transition.layouts.map(item => item.width + 88)));
  const height = Math.ceil(Math.max(300, transition.diff.height + 228, ...transition.layouts.map(item => item.height + 228)));
  const figure = { title, description, width, height, theme, moduleImports };
  return (
    <section className="pk-stage fieldnotes-projection" aria-label={moduleImports ? 'Fieldnotes module imports' : 'Fieldnotes workflow'}>
      <style>{embeddedFontCss}</style>
      <div className="fieldnotes-plate" tabIndex={0} role="region" aria-label={moduleImports ? 'Module import figure' : 'Workflow figure'}>
        <ProjectionFigure {...figure} frame={frame} diff={diff} emphasis={emphasis} selectedId={selectedId} />
      </div>
      <div hidden ref={staticPlate}><StaticProjectionFigure {...figure} frame={transition.diff} diff={comparing} /></div>
      {!hostDownload && <div className="fieldnotes-tools">
        <button type="button" className="fieldnotes-export" ref={exportButton} onClick={() => setExportOpen(true)}
          aria-expanded={exportOpen}><span className="pk-label">Export SVG</span></button>
      </div>}
      {diff && <ChangeDetails data={data} />}
      {!hostDownload && exportOpen && <section className="fieldnotes-source" aria-label="SVG export">
        <label htmlFor="fieldnotes-svg">SVG source</label>
        <p id="fieldnotes-copy">Copy the selected SVG and save it as a .svg file. It includes the complete figure and its embedded fonts.</p>
        <textarea id="fieldnotes-svg" ref={source} value={svg} readOnly rows={4} aria-describedby="fieldnotes-copy" />
        <button type="button" className="fieldnotes-export" onClick={() => {
          setExportOpen(false);
          setSvg('');
          exportButton.current?.focus();
        }}><span className="pk-label">Close export</span></button>
      </section>}
    </section>
  );
}
