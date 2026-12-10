import { arrowHeadStyle, classifyChange, current, drawnEdge, type createGraphTransition } from '@githubnext/projections-sdk/kit';
import { Footer, Heading, Label, Lines, Notebook, SketchShape } from '../../../../../packages/infographics/primitives';
import { drawing, type Theme } from '../../../../../packages/infographics/theme';
import { wrapWords } from '../../../../../packages/infographics/layout';

export type Transition = Awaited<ReturnType<typeof createGraphTransition>>;
export type Frame = ReturnType<Transition>;
type Node = Frame['nodes'][number];
type Status = ReturnType<typeof classifyChange>;

const marks = {
  added: 'Added', removed: 'Removed', modified: 'Modified', renamed: 'Renamed', unchanged: ''
} satisfies Record<Status, string>;

function colors(status: Status, theme: Theme) {
  switch (status) {
    case 'added': return [theme.green, theme.greenWash];
    case 'removed': return [theme.red, theme.redWash];
    case 'modified':
    case 'renamed': return [theme.blue, theme.blueWash];
    default: return [theme.muted, theme.surface];
  }
}

function seedOf(id: string) {
  let seed = 41;
  for (const character of id) seed = (Math.imul(seed, 31) + character.charCodeAt(0)) >>> 0;
  return (seed >>> 1) || 1;
}

function nodeLabel(node: Node, diff: boolean) {
  const entity = current(node, diff ? 1 : node.local);
  return entity.kind === 'trigger' ? 'Workflow triggers' : entity.label;
}

function Edge({ edge, from, to, theme, emphatic, selected }: {
  edge: Frame['edges'][number]; from: Node; to: Node; theme: Theme; emphatic: boolean; selected: boolean;
}) {
  const status = edge.part === 'before' ? 'removed' : edge.part === 'after' ? 'added' : classifyChange(edge);
  const change = emphatic ? status : 'unchanged';
  const [ink] = colors(change, theme);
  const route = drawnEdge(edge, from, to, 2);
  const badge = { added: '+', removed: '−', modified: '~', renamed: '~', unchanged: '' }[change];
  const mid = edge.points[Math.floor(edge.points.length / 2)];
  return (
    <g opacity={edge.opacity} data-entity-id={edge.id} data-change={change} data-projections-selected={selected || undefined}>
      <title>{[marks[change], `${nodeLabel(from, emphatic)} → ${nodeLabel(to, emphatic)}`].filter(Boolean).join(' · ')}</title>
      <path d={route.d} stroke={ink} strokeWidth={drawing.strokeWidth} fill="none" data-projections-edge=""
        strokeDasharray={change === 'removed' ? '5 4' : undefined} />
      <path d={route.head} {...arrowHeadStyle(ink)} />
      {badge && <>
        <circle cx={mid.x} cy={mid.y} r={9} fill={theme.paper} stroke={ink} />
        <Label x={mid.x} y={mid.y + 5} size={16} color={ink} anchor="middle">{badge}</Label>
      </>}
    </g>
  );
}

export function ProjectionFigure({ frame, width, height, title, description, moduleImports, theme, diff, emphasis, selectedId }: {
  frame: Frame; width: number; height: number; title: string; description: string;
  moduleImports: boolean; theme: Theme; diff: boolean; emphasis?: (row: Node | Frame['edges'][number]) => number;
  selectedId?: string | null;
}) {
  const nodes = new Map(frame.nodes.map(node => [node.id, node]));
  const heading = wrapWords(title, Math.max(26, Math.floor((width - 100) / (moduleImports ? 22 : 30))));
  const offset = (heading.length - 1) * 55;
  const subtitle = moduleImports ? 'Arrows point from importer to imported module.' : 'GitHub Actions workflow';
  const footer = diff ? '+ Added   ·   − Removed   ·   ~ Modified or renamed'
    : moduleImports ? undefined : 'Arrows point from each prerequisite to the job that waits for it.';
  return (
    <Notebook title={title} description={description} theme={theme} width={width} height={height + offset} staticMode={diff}>
      <Heading title={heading} markerWidth={0} subtitle={subtitle} />
      <g transform={`translate(44 ${156 + offset})`}>
        {frame.edges.map(edge => {
          const from = nodes.get(edge.fromId);
          const to = nodes.get(edge.toId);
          return from && to && edge.points.length > 1 && <Edge key={edge.key} edge={edge} from={from} to={to}
            theme={theme} emphatic={diff || (emphasis?.(edge) ?? 0) > 0.1} selected={selectedId === edge.id} />;
        })}
        {frame.nodes.map(node => {
          const entity = current(node, diff ? 1 : node.local);
          const status = diff || (emphasis?.(node) ?? 0) > 0.1 ? classifyChange(node) : 'unchanged';
          const [ink, paper] = colors(status, theme);
          const label = nodeLabel(node, diff);
          const lines = wrapWords(label, 22);
          if (lines.length > 2) lines[1] = `${lines[1].slice(0, 20)}…`;
          const note = moduleImports ? entity.id : entity.kind === 'trigger' ? entity.label : entity.data?.environment;
          const caption = typeof note === 'string' ? wrapWords(note, 24)[0] : '';
          const condition = typeof entity.data?.if === 'string' ? `if ${entity.data.if}` : '';
          return (
            <g key={node.id} opacity={node.opacity} data-entity-id={node.id} data-change={status}
              data-projections-selected={selectedId === node.id || undefined}
              transform={`translate(${node.x - node.width / 2} ${node.y - node.height / 2})`}>
              <title>{[label, marks[status], note, condition].filter(Boolean).join(' · ')}</title>
              <SketchShape kind="rect" x={0} y={0} w={node.width} h={node.height} seed={seedOf(node.id)} fill={paper} stroke={ink} />
              <rect x={0} y={0} width={node.width} height={node.height} fill="none" stroke="transparent" data-projections-edge="" />
              <Lines x={node.width / 2} y={29} lines={lines.slice(0, 2)} leading={1.04}
                anchor="middle" size={24} hand weight={700} />
              {caption && <text x={node.width / 2} y={node.height - (marks[status] ? 30 : 14)}
                fontFamily={theme.mono} fontSize={12} textAnchor="middle" fill={ink}>{caption}</text>}
              {marks[status] && <Label x={node.width / 2} y={node.height - 12} size={15} anchor="middle" color={ink}>{marks[status]}</Label>}
            </g>
          );
        })}
      </g>
      {!frame.nodes.length && <Label x={44} y={192 + offset} size={21}>
        {moduleImports ? 'No CLI modules in this revision.' : 'No workflow in this revision.'}
      </Label>}
      {footer && <Footer>{footer}</Footer>}
    </Notebook>
  );
}
