import { createElement, type ComponentType, type ReactNode } from 'react';
import { lucideIconNodes } from './lucide-icons.js';
import type { IconReference } from './core.js';
import { Footer, useSketch } from './primitives.js';
import type { Theme } from './theme.js';
import { streamlineUltimateColor } from './streamline-icons.js';

/** SVG components render inline and receive a square target size in notebook units. */
export type IconPack = Readonly<Record<string, ComponentType<{ width: number; height: number }>>>;
export type IconPacks = Readonly<Record<string, IconPack>>;

const streamlinePrefix = 'streamline-ultimate-color';

export const streamlineIconCredit = 'Ultimate Colors icons by Streamline · CC BY 4.0';

export const lucideIconCredit = 'Lucide icons · ISC License';

/** Outline icons that draw in `currentColor`, so they take the theme ink or a step's tone. */
export const lucide: IconPack = Object.fromEntries(Object.entries(lucideIconNodes).map(([name, nodes]) => [name,
  function LucideIcon({ width, height }: { width: number; height: number }) {
    return <svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      {nodes.map(([tag, attributes], index) => createElement(tag, { key: index, ...attributes }))}
    </svg>;
  }
]));

const builtInPacks: Readonly<Record<string, IconPack>> = { [streamlinePrefix]: streamlineUltimateColor, lucide };
const packMetadata: Readonly<Record<string, string>> = {
  [streamlinePrefix]: `${streamlineIconCredit}\nhttps://github.com/iconify/icon-sets/blob/master/json/streamline-ultimate-color.json\nhttps://creativecommons.org/licenses/by/4.0/`,
  lucide: `${lucideIconCredit}\nhttps://lucide.dev\nhttps://github.com/lucide-icons/lucide/blob/main/LICENSE`
};

function builtInPack(icon: IconReference) {
  const [pack, name] = icon.split(':');
  return Object.hasOwn(builtInPacks, pack) && Object.hasOwn(builtInPacks[pack], name) ? pack : undefined;
}

export function isBuiltInIcon(icon: IconReference) {
  return builtInPack(icon) !== undefined;
}

/** Lucide twins for the Streamline icons, drawn when a theme sets `iconStyle: 'outline'`. */
const outlineTwins: Readonly<Record<string, { name: string; tone: 'ink' | 'red' | 'blue' | 'green' }>> = {
  'desktop-computer-pc': { name: 'monitor', tone: 'blue' },
  'notes-paper-text': { name: 'file-text', tone: 'green' },
  'alarm-bell-ring': { name: 'bell-ring', tone: 'red' },
  'database-1': { name: 'database', tone: 'blue' }
};

/** True for bundled icons whose license asks for visible credit (the Streamline pack, CC BY 4.0) in this theme. */
export function needsVisibleCredit(icon: IconReference, theme?: Pick<Theme, 'iconStyle'>) {
  return builtInPack(icon) === streamlinePrefix && theme?.iconStyle !== 'outline';
}

/** The visible Streamline credit for a custom composition. Draws nothing when the theme swaps in outline icons. */
export function StreamlineCredit() {
  const { theme } = useSketch();
  return theme.iconStyle === 'outline' ? null : <Footer>{streamlineIconCredit}</Footer>;
}

/** Draw a decorative icon next to a text label. Coordinates locate its upper-left corner. */
export function DiagramIcon({ icon, x, y, size = 48, color, iconPacks, fallback = null }: {
  icon: IconReference;
  x: number;
  y: number;
  size?: number;
  color?: string;
  iconPacks?: IconPacks;
  fallback?: ReactNode;
}) {
  const { theme } = useSketch();
  const [pack, name, extra] = icon.split(':');
  if (extra !== undefined) return fallback;

  let builtIn = builtInPack(icon);
  const twin = builtIn === streamlinePrefix && theme.iconStyle === 'outline' ? outlineTwins[name] : undefined;
  if (twin) builtIn = 'lucide';
  const registered = iconPacks && Object.hasOwn(iconPacks, pack) ? iconPacks[pack] : undefined;
  const icons = builtIn ? builtInPacks[builtIn] : registered;
  const drawn = twin?.name ?? name;
  if (!icons || !Object.hasOwn(icons, drawn)) return fallback;
  const Icon = icons[drawn];

  return (
    <g transform={`translate(${x} ${y})`} color={color ?? (twin ? theme[twin.tone] : theme.ink)}
      aria-hidden="true" data-diagram-icon={icon}>
      {builtIn && <metadata>{packMetadata[builtIn]}</metadata>}
      <Icon width={size} height={size} />
    </g>
  );
}
