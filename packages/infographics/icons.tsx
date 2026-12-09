import { createElement, type ComponentType, type ReactNode } from 'react';
import { lucideIconNodes } from './lucide-icons.js';
import type { IconReference } from './core.js';
import { useSketch } from './primitives.js';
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

/** True for bundled icons whose license asks for visible credit (the Streamline pack, CC BY 4.0). */
export function needsVisibleCredit(icon: IconReference) {
  return builtInPack(icon) === streamlinePrefix;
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

  const builtIn = builtInPack(icon);
  const registered = iconPacks && Object.hasOwn(iconPacks, pack) ? iconPacks[pack] : undefined;
  const icons = builtIn ? builtInPacks[builtIn] : registered;
  if (!icons || !Object.hasOwn(icons, name)) return fallback;
  const Icon = icons[name];

  return (
    <g transform={`translate(${x} ${y})`} color={color ?? theme.ink} aria-hidden="true" data-diagram-icon={icon}>
      {builtIn && <metadata>{packMetadata[builtIn]}</metadata>}
      <Icon width={size} height={size} />
    </g>
  );
}
