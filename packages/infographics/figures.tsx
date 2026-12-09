import { motion, useReducedMotion } from 'motion/react';
import type { ComponentType } from 'react';
import type { BarDatum, FigureContent, FigureSpec } from './core.js';
import { firstRow, layoutBars, layoutProcess, wrapWords } from './layout.js';
import { Arrow, Footer, Heading, Label, Lines, Notebook, Reveal, SketchShape, useSketch } from './primitives.js';
import { DiagramIcon, needsVisibleCredit, streamlineIconCredit, type IconPacks } from './icons.js';
import { drawing, typographySizes, type Theme } from './theme.js';

export type Story = FigureContent & {
  steps: readonly [string, ...string[]];
  Graphic: ComponentType;
  number?: string;
  width?: number;
  height?: number;
};

type ViewProps = { theme?: Theme; stage?: number; staticMode?: boolean };

export function StoryFigure({ story, ...view }: { story: Story } & ViewProps) {
  const { Graphic } = story;
  return <Notebook {...view} title={story.title} description={story.description} width={story.width} height={story.height}><Graphic /></Notebook>;
}

export function BarPlot({ data, unit, seed = 701, top = firstRow }: {
  data: readonly BarDatum[]; unit: string; seed?: number; top?: number;
}) {
  const { theme, stage, staticMode, width } = useSketch();
  const reduced = useReducedMotion();
  const left = Math.min(308, Math.round(width / 3));
  const plotWidth = Math.max(1, width - left - 140);
  const { x, ticks, rows, bottom } = layoutBars(data, plotWidth, top, Math.max(1, Math.floor((left - 40) / 11)));
  const format = (value: number) => value.toLocaleString('en', { maximumSignificantDigits: 10, notation: 'standard' });
  const compact = (value: number) => {
    const label = format(value);
    return label.length <= 9 ? label : value.toExponential(3);
  };
  return (
    <g>
      <Label x={left} y={top - 16} size={18} color={theme.muted}>{unit}</Label>
      {ticks.map(tick => (
        <g key={tick}>
          <path d={`M${left + x(tick)} ${top} V${bottom}`} stroke={tick === 0 ? theme.muted : theme.rule} opacity={tick === 0 ? 1 : 0.5} />
          <Label x={left + x(tick)} y={bottom + 24} anchor="middle" size={17} color={theme.muted}>{compact(tick)}</Label>
        </g>
      ))}
      {rows.map((datum, index) => {
        const y = datum.middle - 14;
        const barWidth = x(datum.value);
        const visible = staticMode || stage >= index;
        const ink = [theme.blue, theme.red, theme.green][index % 3];
        const fill = [theme.blueWash, theme.redWash, theme.greenWash][index % 3];
        const bar = barWidth > 0 && (
          <>
            <rect x={left} y={y} width={barWidth} height={28} fill={fill} />
            <SketchShape kind="rect" x={left} y={y} w={barWidth} h={28}
              fill={ink} stroke="none" strokeWidth={0.8} roughness={0.28} fillStyle="hachure" seed={seed + index} />
          </>
        );
        return (
          <g key={index} aria-hidden={!visible || undefined} opacity={visible ? 1 : 0}>
            <Lines x={left - 17} y={y + 20 - (datum.lines.length - 1) * 9.5} lines={datum.lines} hand size={23} anchor="end" leading={0.83} />
            {staticMode || reduced ? bar : (
              <motion.g initial={false} animate={{ scaleX: visible ? 1 : 0 }}
                style={{ transformOrigin: `${left}px 0px` }} transition={{ duration: 0.6 }}>
                {bar}
              </motion.g>
            )}
            <Label x={left + barWidth + 12} y={y + 22} size={25} hand weight={700}>{compact(datum.value)}</Label>
          </g>
        );
      })}
    </g>
  );
}

/** Render a prevalidated JSON process or chart, with a complete view by default. */
export function SpecFigure({ spec, iconPacks, ...view }: { spec: FigureSpec; iconPacks?: IconPacks } & ViewProps) {
  const annotations = spec.kind === 'process'
    ? spec.steps.map(step => `${step.label}. ${step.caption}`)
    : spec.data.map(datum => `${datum.label} ${datum.value} ${spec.unit}`);
  const description = [spec.description, ...annotations].join(' ');
  const title = wrapWords(spec.title, 33);
  const titleOffset = (title.length - 1) * typographySizes.title;
  const top = firstRow + titleOffset;
  const process = spec.kind === 'process' ? layoutProcess(spec.steps, 157 + titleOffset) : undefined;
  const bottom = spec.kind === 'bars' ? layoutBars(spec.data, 1, top, 24).bottom + 63 : process?.bottom;
  const needsIconCredit = process?.rows.some(({ icon }) => icon && needsVisibleCredit(icon, view.theme));
  return (
    <Notebook {...view} title={spec.title} description={description} width={drawing.width}
      height={Math.max(300, (bottom ?? 0) + (needsIconCredit ? 42 : 0))}>
      <Heading kicker={spec.kind === 'bars' ? 'Data study' : 'Process study'} title={title}
        markerWidth={Math.min(390, 22 * (title.at(-1)?.length ?? 0))} />
      {spec.kind === 'bars'
        ? <BarPlot data={spec.data} unit={spec.unit} top={top} />
        : <ProcessRows rows={process?.rows ?? []} iconPacks={iconPacks} />}
      {needsIconCredit && <Footer>{streamlineIconCredit}</Footer>}
    </Notebook>
  );
}

function ProcessRows({ rows, iconPacks }: { rows: ReturnType<typeof layoutProcess>['rows']; iconPacks?: IconPacks }) {
  const { theme } = useSketch();
  return rows.map(({ y, label, caption, captionY, icon, tone }, index) => {
    const previous = rows[index - 1];
    const number = <>
      <SketchShape kind="ellipse" x={70} y={y + 10} w={45} h={45} seed={1401 + index * 3} fill={theme.wash} />
      <Label x={70} y={y + 19} hand size={24} anchor="middle">{index + 1}</Label>
    </>;
    return (
      <Reveal step={index} key={index}>
        {previous && <Arrow from={[70, previous.y + 37]} to={[70, y - 16]} seed={1400 + index * 3} color={theme.green} />}
        {icon ? <DiagramIcon icon={icon} iconPacks={iconPacks} color={tone && theme[tone]} x={47.5} y={y - 12.5} size={45} fallback={number} /> : number}
        <Lines x={112} y={y + 5} hand size={30} weight={700} lines={label} leading={0.97} />
        <Lines x={113} y={captionY} lines={caption} size={21} color={theme.muted} leading={1.05} />
      </Reveal>
    );
  });
}
