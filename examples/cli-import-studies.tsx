import type { Story } from '../packages/infographics/figures';
import { Footer, Heading, Label, Note, Panel, Reveal, SketchShape, useSketch } from '../packages/infographics/primitives';
import introduction from './cli-introduction.comparison.json';
import customThemes from './cli-custom-themes.comparison.json';

const source = 'https://github.com/Tjeerd-menno/fieldnotes-technical-infographics';
const cardWidth = 218;
const cardHeight = 68;
const locations = {
  'bin/fieldnotes.mjs': { x: 52, y: 242, seed: 2011 },
  'bin/process-input.mjs': { x: 365, y: 164, seed: 2012 },
  'bin/render-process.mjs': { x: 365, y: 254, seed: 2013 },
  'bin/theme-input.mjs': { x: 365, y: 344, seed: 2014 },
  'bin/process-diff.mjs': { x: 365, y: 434, seed: 2015 },
  'bin/markdown.mjs': { x: 685, y: 338, seed: 2016 }
};

function cliImportStudy(comparison: typeof introduction | typeof customThemes, details: Pick<Story, 'id' | 'title' | 'steps'> & { number: string }) {
  const { before, after } = comparison;
  const from = before.provenance.revision.commit;
  const to = after.provenance.revision.commit;
  const firstVersion = before.extraction.entities.length === 0;
  const added = new Set(comparison.comparison.changes.filter(change => change.status === 'added').map(change => change.id));
  const modules = new Map(after.extraction.entities.map(entity => {
    const position = locations[entity.id as keyof typeof locations];
    if (!position) throw new Error(`Missing CLI study layout for ${entity.id}`);
    const y = firstVersion && entity.id === 'bin/process-diff.mjs' ? locations['bin/theme-input.mjs'].y : position.y;
    return [entity.id, { ...position, y, label: entity.label, added: added.has(entity.id) }] as const;
  }));
  const edges = after.extraction.relationships.map((edge, index) => {
    const importer = modules.get(edge.from)!;
    const imported = modules.get(edge.to)!;
    const outgoing = after.extraction.relationships.filter(other => other.from === edge.from)
      .sort((a, b) => modules.get(a.to)!.y - modules.get(b.to)!.y);
    const incoming = after.extraction.relationships.filter(other => other.to === edge.to)
      .sort((a, b) => modules.get(a.from)!.y - modules.get(b.from)!.y);
    const portOffset = (ports: readonly { id: string }[]) => (ports.findIndex(port => port.id === edge.id) - (ports.length - 1) / 2) * 13;
    const x = importer.x + cardWidth + 4;
    const y = importer.y + cardHeight / 2 + portOffset(outgoing);
    const endX = imported.x - 4;
    const endY = imported.y + cardHeight / 2 + portOffset(incoming);
    const bend = (x + endX) / 2;
    const path = `M${x} ${y} C${bend} ${y} ${bend} ${endY} ${endX} ${endY}`
      + ` M${endX - 10} ${endY - 5} L${endX} ${endY} L${endX - 10} ${endY + 5}`;
    return { ...edge, path, seed: 2041 + index, added: added.has(edge.id),
      description: `${importer.label} imports ${imported.label}${added.has(edge.id) ? ' (added)' : ''}` };
  });

  function CliImportFigure() {
    const { theme, stage, staticMode } = useSketch();
    return (
      <>
        <Heading title={details.title} subtitle="Arrows point from each module to the module it imports." markerWidth={0} />
        {firstVersion && !staticMode && stage === 0 && (
          <Label x={52} y={243} size={24} color={theme.muted}>The process CLI does not exist in this revision.</Label>
        )}
        {edges.map(edge => (
          <Reveal key={edge.id} step={edge.added ? 1 : 0}>
            <g data-cli-import={edge.id}>
              <title>{edge.description}</title>
              <SketchShape kind="path" d={edge.path} seed={edge.seed} stroke={edge.added ? theme.green : theme.muted} />
            </g>
          </Reveal>
        ))}
        {[...modules].map(([id, module]) => (
          <Reveal key={id} step={module.added ? 1 : 0}>
            <g data-cli-module={id}>
              <Panel x={module.x} y={module.y} w={cardWidth} h={cardHeight} seed={module.seed} title={module.label}
                fill={module.added ? theme.greenWash : theme.surface} stroke={module.added ? theme.green : theme.rule} />
              {module.added && !firstVersion && (
                <Label x={module.x + cardWidth / 2} y={module.y + 55} size={17} color={theme.green} anchor="middle">Added</Label>
              )}
            </g>
          </Reveal>
        ))}
        {firstVersion && <Reveal step={1}>
          <Note x={52} y={459} color={theme.green}>All five modules and their imports are new.</Note>
        </Reveal>}
        <Footer>{`GitHub Next Projections · ${from.slice(0, 7)} to ${to.slice(0, 7)} · Local imports within bin/`}</Footer>
      </>
    );
  }

  return {
    ...details,
    kind: 'Code comparison',
    height: firstVersion ? 521 : 564,
    description: `GitHub Next Projections compared ${from.slice(0, 7)} with ${to.slice(0, 7)}. ${details.steps.join(' ')} ${edges.map(edge => edge.description).join('. ')}.`,
    source: { title: `Compare the revisions on GitHub`, url: `${source}/compare/${from}...${to}` },
    Graphic: CliImportFigure
  } satisfies Story & { kind: string; source: { title: string; url: string } };
}

export const cliIntroduction = cliImportStudy(introduction, {
  id: 'cli-introduction',
  number: '11',
  title: 'The first process CLI',
  steps: [
    'The process CLI did not exist before this commit.',
    'The first process CLI adds five modules and five import connections. The renderer and diff modules share the Markdown helper.'
  ]
});

export const cliCustomThemes = cliImportStudy(customThemes, {
  id: 'cli-custom-themes',
  number: '12',
  title: 'Custom themes in the CLI',
  steps: [
    'The CLI already imports local modules to read, compare and render process definitions.',
    'The CLI adds theme-input.mjs to load built-in themes or theme files and check contrast.'
  ]
});
