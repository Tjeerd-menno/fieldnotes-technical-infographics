import type { ComponentType, ReactNode } from 'react';
import type { IconReference } from './core.js';
import { useSketch } from './primitives.js';
import { streamlineUltimateColor } from './streamline-icons.js';

/** SVG components render inline and receive a square target size in notebook units. */
export type IconPack = Readonly<Record<string, ComponentType<{ width: number; height: number }>>>;
export type IconPacks = Readonly<Record<string, IconPack>>;

const streamlinePrefix = 'streamline-ultimate-color';

export const streamlineIconCredit = 'Ultimate Colors icons by Streamline · CC BY 4.0';

export function isBuiltInIcon(icon: IconReference) {
  const prefix = `${streamlinePrefix}:`;
  return icon.startsWith(prefix) && Object.hasOwn(streamlineUltimateColor, icon.slice(prefix.length));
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

  const builtIn = isBuiltInIcon(icon);
  const registered = iconPacks && Object.hasOwn(iconPacks, pack) ? iconPacks[pack] : undefined;
  const icons = builtIn ? streamlineUltimateColor : registered;
  if (!icons || !Object.hasOwn(icons, name)) return fallback;
  const Icon = icons[name];

  return (
    <g transform={`translate(${x} ${y})`} color={color ?? theme.ink} aria-hidden="true" data-diagram-icon={icon}>
      {builtIn && <metadata>{`${streamlineIconCredit}\nhttps://github.com/iconify/icon-sets/blob/master/json/streamline-ultimate-color.json\nhttps://creativecommons.org/licenses/by/4.0/`}</metadata>}
      <Icon width={size} height={size} />
    </g>
  );
}
