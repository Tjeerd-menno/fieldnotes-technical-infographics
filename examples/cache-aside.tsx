import { motion, useReducedMotion } from 'motion/react';
import { DiagramIcon, streamlineIconCredit, type IconPacks, type IconReference } from '../packages/infographics';
import { Arrow, Footer, Heading, Label, Reveal, SketchShape, useSketch, type Point } from '../packages/infographics/primitives';
import { themes } from '../packages/infographics/theme';
import type { GalleryStory } from './stories';

function CacheSlots({ width, height }: { width: number; height: number }) {
  return (
    <svg width={width} height={height} viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
      <rect x="2.5" y="4.5" width="19" height="15" rx="2" fill={themes.paper.blueWash} />
      <path d="M8.8 5v14m6.4-14v14" />
      <path d="M5.2 12h1m5.3 0h1" strokeWidth="2" />
    </svg>
  );
}

const iconPacks = { memory: { slots: CacheSlots } } satisfies IconPacks;
const actors = [
  { x: 126, icon: 'streamline-ultimate-color:desktop-computer-pc', label: 'Application', detail: 'owns the read' },
  { x: 478, icon: 'memory:slots', label: 'Cache', detail: 'holds a copy' },
  { x: 822, icon: 'streamline-ultimate-color:database-1', label: 'Data store', detail: 'holds the source record' }
] satisfies readonly { x: number; icon: IconReference; label: string; detail: string }[];

type Route = {
  points: readonly [Point, Point, ...Point[]];
  label: string;
  captionY: number;
  tone: 'muted' | 'green' | 'red' | 'blue';
};

const routes: readonly Route[] = [
  { points: [[185, 206], [420, 206]], label: 'Look up key', captionY: 196, tone: 'muted' },
  { points: [[420, 243], [185, 243]], label: 'Hit · return cached value', captionY: 233, tone: 'green' },
  { points: [[128, 326], [128, 372], [802, 372], [802, 326]], label: 'Miss · read from the data store', captionY: 361, tone: 'red' },
  { points: [[849, 326], [849, 431], [94, 431], [94, 326]], label: 'Return source value to the application', captionY: 420, tone: 'blue' },
  { points: [[185, 280], [420, 280]], label: 'Fill cache for the next read', captionY: 270, tone: 'blue' }
];

function ReadRoute({ route, step }: { route: Route; step: number }) {
  const { theme, stage, staticMode } = useSketch();
  const reduced = useReducedMotion();
  const { points, label, captionY, tone } = route;
  const lead = points.slice(0, -1);
  const from = points[points.length - 2];
  const to = points[points.length - 1];
  const seed = 1200 + step * 4;
  const color = theme[tone];
  const longRoute = lead.length > 1;

  return (
    <Reveal step={step}>
      {longRoute && <SketchShape kind="path" d={`M${lead.map(point => point.join(' ')).join(' L')}`}
        seed={seed} stroke={color} roughness={0.45} />}
      <Arrow from={from} to={to} seed={seed + 1} color={color} />
      <Label x={longRoute ? 474 : 302} y={captionY} size={22} hand weight={700} color={color} anchor="middle">{label}</Label>
      {!staticMode && !reduced && stage === step && (
        <motion.circle data-route-packet="" aria-hidden="true" r={5} fill={color} stroke={theme.paper} strokeWidth="1.5"
          initial={{ cx: points[0][0], cy: points[0][1] }}
          animate={{ cx: points.map(point => point[0]), cy: points.map(point => point[1]) }}
          transition={{ duration: longRoute ? 1 : 0.7, ease: 'linear', times: longRoute ? [0, 0.15, 0.85, 1] : undefined }} />
      )}
    </Reveal>
  );
}

function CacheAside() {
  const { theme } = useSketch();
  return (
    <>
      <Heading kicker="08 / Read paths" title="Cache hit or cache miss?"
        subtitle="The application checks the cache first and fetches the source on a miss." markerWidth={420} />
      {actors.map(({ x, icon, label, detail }) => (
        <g key={icon}>
          <circle cx={x} cy={233} r={45} fill={themes.paper.surface} aria-hidden="true" />
          <DiagramIcon icon={icon} x={x - 34} y={199} size={68} iconPacks={iconPacks} color={themes.paper.blue} />
          <Label x={x} y={297} hand size={29} weight={700} anchor="middle">{label}</Label>
          <Label x={x} y={318} size={17} color={theme.muted} anchor="middle">{detail}</Label>
        </g>
      ))}
      {routes.map((route, step) => <ReadRoute key={route.label} route={route} step={step} />)}
      <Footer>{streamlineIconCredit}</Footer>
    </>
  );
}

export const cacheAside = {
  id: 'cache-aside',
  number: '08',
  title: 'Cache hit and miss',
  kind: 'Animated architecture',
  height: 506,
  description: 'The application looks up a key in the cache. On a hit it returns the cached value and skips the source. On a miss it reads the data store, receives the source value, and puts a copy in the cache for later reads.',
  steps: [
    'The application looks up the key in the cache.',
    'On a hit, the cached value goes back to the application. This path skips the data store.',
    'On a miss, the application asks the data store for the record.',
    'The data store returns the source value.',
    'The application puts a copy in the cache for later reads and returns the value.'
  ],
  source: { title: 'Cache-Aside pattern · Microsoft Azure Architecture Center', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside' },
  Graphic: CacheAside
} satisfies GalleryStory;
