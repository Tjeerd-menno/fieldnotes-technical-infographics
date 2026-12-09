import { createContext, useContext, useId, useMemo, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import rough from 'roughjs';
import type { Options } from 'roughjs/bin/core';
import { drawing, themes, typographySizes, type Theme } from './theme.js';

const generator = rough.generator();

type SketchContext = {
  theme: Theme;
  stage: number;
  staticMode: boolean;
  width: number;
  height: number;
};

const context = createContext<SketchContext | null>(null);
const revealContext = createContext(true);

export function useSketch() {
  const notebook = useContext(context);
  if (!notebook) throw new Error('Sketch primitives require a Notebook');
  return notebook;
}

export type NotebookProps = {
  title: string;
  description: string;
  children: ReactNode;
  theme?: Theme;
  stage?: number;
  staticMode?: boolean;
  width?: number;
  height?: number;
  grid?: boolean;
};

export function Notebook({
  title, description, children, theme = themes.paper, stage = Infinity,
  staticMode = false, width = drawing.width, height = drawing.height, grid = true
}: NotebookProps) {
  const id = 'fieldnote-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const gap = theme.gridSize ?? drawing.gridSize;
  const background = grid ? theme.background ?? 'grid' : 'plain';
  const pattern = {
    grid: <path d={`M${gap} 0H0V${gap}`} fill="none" stroke={theme.grid} />,
    dots: <circle cx={gap / 2} cy={gap / 2} r={1.3} fill={theme.grid} />,
    ruled: <path d={`M0 ${gap - 0.5}H${gap}`} fill="none" stroke={theme.grid} />,
    plain: null
  }[background];
  return (
    <context.Provider value={{ theme, stage, staticMode, width, height }}>
      <svg
        xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${width} ${height}`}
        width={width} height={height} role="img"
        aria-labelledby={`${id}-title`} aria-describedby={`${id}-desc`}
        data-notebook="" fontFamily={theme.body}
        style={{ display: 'block', width: '100%', height: 'auto' }}
      >
        <title id={`${id}-title`}>{title}</title>
        <desc id={`${id}-desc`}>{description}</desc>
        <defs>
          {pattern && <pattern id={`${id}-grid`} width={gap} height={gap} patternUnits="userSpaceOnUse">{pattern}</pattern>}
        </defs>
        <rect width={width} height={height} fill={theme.paper} />
        {pattern && <rect width={width} height={height} fill={`url(#${id}-grid)`} />}
        {children}
      </svg>
    </context.Provider>
  );
}

export type FillStyle = 'solid' | 'hachure' | 'cross-hatch' | 'dots' | 'zigzag' | 'zigzag-line' | 'dashed';
export type Point = readonly [number, number];

export type ShapeProps = ({
  kind: 'rect' | 'ellipse';
  x: number;
  y: number;
  w: number;
  h: number;
} | {
  kind: 'path';
  d: string;
}) & {
  seed: number;
  stroke?: string;
  fill?: string;
  strokeWidth?: number;
  roughness?: number;
  fillStyle?: FillStyle;
};

// Built-in themes leave these unset, so their geometry stays byte-for-byte identical.
const lineScale = (theme: Theme) => theme.strokeWidth === undefined ? 1 : theme.strokeWidth / drawing.strokeWidth;
const roughScale = (theme: Theme) => theme.roughness === undefined ? 1 : theme.roughness / drawing.roughness;

export function SketchShape(props: ShapeProps) {
  const { theme } = useSketch();
  const {
    kind, seed, stroke = theme.ink, fill = 'none', fillStyle = 'solid'
  } = props;
  // A theme's line weight and roughness scale every mark, including ones drawn at explicit values.
  const strokeWidth = (props.strokeWidth ?? drawing.strokeWidth) * lineScale(theme);
  const roughness = (props.roughness ?? drawing.roughness) * roughScale(theme);
  const hachureGap = theme.hatchGap ?? drawing.hatchGap;

  const path = kind === 'path' ? props.d : undefined;
  const x = kind === 'path' ? 0 : props.x;
  const y = kind === 'path' ? 0 : props.y;
  const w = kind === 'path' ? 0 : props.w;
  const h = kind === 'path' ? 0 : props.h;
  const paths = useMemo(() => {
    const options: Options = {
      seed: Number.isSafeInteger(seed) && seed > 0 ? seed : 1,
      stroke, fill, strokeWidth, roughness, fillStyle, hachureGap,
      fixedDecimalPlaceDigits: 2, preserveVertices: kind === 'path'
    };
    if (path !== undefined) return generator.toPaths(generator.path(path, options));
    const radius = Math.min(theme.cornerRadius ?? 0, Math.abs(w) / 2, Math.abs(h) / 2);
    if (kind === 'rect' && radius > 0) {
      const [r, right, bottom] = [radius, x + w, y + h];
      const rounded = `M${x + r} ${y}H${right - r}Q${right} ${y} ${right} ${y + r}V${bottom - r}` +
        `Q${right} ${bottom} ${right - r} ${bottom}H${x + r}Q${x} ${bottom} ${x} ${bottom - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
      return generator.toPaths(generator.path(rounded, options));
    }
    const shape = kind === 'rect'
      ? generator.rectangle(x, y, w, h, options)
      : generator.ellipse(x, y, w, h, options);
    return generator.toPaths(shape);
  }, [kind, path, x, y, w, h, seed, stroke, fill, strokeWidth, roughness, fillStyle, hachureGap, theme.cornerRadius]);

  return (
    <g aria-hidden="true">
      {paths.map((drawable, index) => (
        <path key={index} d={drawable.d} stroke={drawable.stroke} strokeWidth={drawable.strokeWidth}
          fill={drawable.fill} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </g>
  );
}

type LabelProps = {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  hand?: boolean;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
};

export function Label({ x, y, children, size = typographySizes.body, hand, color, anchor = 'start', weight = 400 }: LabelProps) {
  const { theme } = useSketch();
  return (
    <text x={x} y={y} fontFamily={hand ? theme.heading : theme.body}
      fontSize={size * ((hand ? theme.headingScale : theme.bodyScale) ?? 1)}
      fontWeight={weight} fill={color ?? theme.ink} textAnchor={anchor}>
      {children}
    </text>
  );
}

type LinesProps = Omit<LabelProps, 'children'> & { lines: readonly string[]; leading?: number };

export function Lines({ lines, size = 21, leading = 1.25, ...label }: LinesProps) {
  return (
    <Label {...label} size={size}>
      {lines.map((line, index) => (
        <tspan key={index} x={label.x} dy={index === 0 ? 0 : size * leading}>{line}</tspan>
      ))}
    </Label>
  );
}

export function Marker({ x, y, width, seed = 12 }: { x: number; y: number; width: number; seed?: number }) {
  const { theme } = useSketch();
  const end = x + width;
  if (theme.marker === 'none') return null;
  if (theme.marker === 'underline') {
    return <SketchShape kind="path" seed={seed} stroke={theme.highlight} strokeWidth={2.5} roughness={0.45}
      d={`M${x} ${y + 17} L${end} ${y + 17}`} />;
  }
  return <SketchShape kind="path" seed={seed} fill={theme.highlight} stroke="none" roughness={0.45}
    d={`M${x} ${y + 3} Q${x + width / 2} ${y - 4} ${end} ${y} L${end - 3} ${y + 15} Q${x + width / 2} ${y + 11} ${x} ${y + 17} Z`} />;
}

export function Heading({ kicker, title, subtitle, markerWidth = 370 }: {
  kicker?: string; title: string | readonly string[]; subtitle?: string; markerWidth?: number;
}) {
  const { theme, width } = useSketch();
  const lines = typeof title === 'string' ? [title] : title;
  const finalLine = 94 + Math.max(0, lines.length - 1) * typographySizes.title;
  return (
    <g>
      {kicker && <text x="44" y="39" fontFamily={theme.mono} fontSize={typographySizes.metadata} fill={theme.muted} letterSpacing="2">{kicker.toUpperCase()}</text>}
      {markerWidth > 0 && width > 88 && <Marker x={44} y={finalLine - 10} width={Math.min(markerWidth, width - 88)} />}
      <Lines x={42} y={94} size={typographySizes.title} leading={1} lines={lines} hand weight={700} />
      {subtitle && <Label x={44} y={finalLine + 38} size={typographySizes.subtitle} color={theme.muted}>{subtitle}</Label>}
    </g>
  );
}

export function Reveal({ step, children }: { step: number; children: ReactNode }) {
  const { stage, staticMode } = useSketch();
  const parentVisible = useContext(revealContext);
  const reduced = useReducedMotion();
  const visible = staticMode || (parentVisible && stage >= step);
  if (staticMode) return <g data-reveal-step={step}>{children}</g>;
  return (
    <revealContext.Provider value={visible}>
      <motion.g initial={false} animate={{ opacity: visible ? 1 : 0, y: visible ? 0 : 6 }}
        transition={{ duration: reduced ? 0 : 0.38, ease: 'easeOut' }} aria-hidden={!visible || undefined}>
        {children}
      </motion.g>
    </revealContext.Provider>
  );
}

export function Arrow({ from, to, seed, label, color, curve = 0 }: {
  from: Point; to: Point; seed: number; label?: string; color?: string; curve?: number;
}) {
  const { theme, staticMode } = useSketch();
  const visible = useContext(revealContext);
  const reduced = useReducedMotion();
  const [x, y] = from;
  const [endX, endY] = to;
  const midX = (endX + x) / 2;
  const midY = (endY + y) / 2 + curve;
  const angle = Math.atan2(endY - midY, endX - midX);
  const head = 11;
  const end = (offset: number) => `${endX - head * Math.cos(angle + offset)} ${endY - head * Math.sin(angle + offset)}`;
  const line = `M${x} ${y} Q${midX} ${midY} ${endX} ${endY}`;
  const tip = `M${end(-0.48)} L${endX} ${endY} L${end(0.48)}`;
  const stroke = color ?? theme.ink;
  return (
    <g>
      {staticMode || reduced
        ? <SketchShape kind="path" d={line} seed={seed} stroke={stroke} />
        : <motion.path d={line} fill="none" stroke={stroke} strokeWidth={drawing.strokeWidth * lineScale(theme)}
            strokeLinecap="round" initial={false} animate={{ pathLength: visible ? 1 : 0 }}
            transition={{ duration: 0.55 }} />}
      <SketchShape kind="path" d={tip} seed={seed + 1} stroke={stroke} />
      {label && <Label x={midX} y={(y + endY + 2 * midY) / 4 - 17} size={20} hand anchor="middle" color={stroke}>{label}</Label>}
    </g>
  );
}

export function Note({ x, y, children, color, anchor }: {
  x: number; y: number; children: string; color?: string; anchor?: LabelProps['anchor'];
}) {
  const { theme } = useSketch();
  return <Label x={x} y={y} size={typographySizes.annotation} hand anchor={anchor} color={color ?? theme.red}>{children}</Label>;
}

export function Panel({ x, y, w, h, seed, title, lines, fill, stroke }: {
  x: number; y: number; w: number; h: number; seed: number; title: string;
  lines?: readonly string[]; fill?: string; stroke?: string;
}) {
  const { theme } = useSketch();
  return (
    <g>
      <SketchShape kind="rect" x={x} y={y} w={w} h={h} seed={seed} fill={fill ?? theme.surface} stroke={stroke} />
      <Label x={x + w / 2} y={y + 34} size={29} hand weight={700} anchor="middle">{title}</Label>
      {lines && <Lines x={x + w / 2} y={y + 65} lines={lines} size={20} anchor="middle" />}
    </g>
  );
}

export function Footer({ children }: { children: string }) {
  const { theme, height, width } = useSketch();
  return (
    <g>
      <SketchShape kind="path" d={`M44 ${height - 49} Q${width / 2} ${height - 46} ${width - 44} ${height - 49}`}
        seed={99} stroke={theme.rule} strokeWidth={1} roughness={0.5} />
      <Label x={44} y={height - 20} size={typographySizes.caption} color={theme.muted}>{children}</Label>
    </g>
  );
}
