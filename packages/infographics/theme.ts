export type ThemeName = 'paper' | 'night' | 'blueprint';
export type ThemeBackground = 'grid' | 'dots' | 'ruled' | 'plain';
export type ThemeMarker = 'highlight' | 'underline' | 'none';
export type ThemeIconStyle = 'color' | 'outline';
export type Theme = {
  paper: string;
  surface: string;
  ink: string;
  muted: string;
  grid: string;
  rule: string;
  red: string;
  blue: string;
  green: string;
  highlight: string;
  wash: string;
  blueWash: string;
  redWash: string;
  greenWash: string;
  heading: string;
  body: string;
  ui: string;
  mono: string;
  /** How `Marker` emphasizes headings: a highlighter stroke behind the text, a thin underline, or nothing. */
  marker?: ThemeMarker;
  /** `outline` draws the bundled Streamline icons as their Lucide outline twins in theme colors. Defaults to `color`. */
  iconStyle?: ThemeIconStyle;
  /** Paper pattern drawn under every figure. Defaults to `grid`. */
  background?: ThemeBackground;
  /** Pattern spacing in notebook units. Defaults to `drawing.gridSize`. */
  gridSize?: number;
  /** Default line weight. Lines drawn at other weights scale by the same ratio. */
  strokeWidth?: number;
  /** Default Rough.js roughness. 0 draws clean, ruler-straight lines; other values scale by the same ratio. */
  roughness?: number;
  /** Spacing between hatch lines. Defaults to `drawing.hatchGap`. */
  hatchGap?: number;
  /** Corner radius for sketched rectangles such as cards. Defaults to 0. */
  cornerRadius?: number;
  /** Size multiplier for `heading` text, so a wider font than Caveat still fits the layout. */
  headingScale?: number;
  /** Size multiplier for `body` text, so a wider font than Newsreader still fits the layout. */
  bodyScale?: number;
};

export const typography = {
  heading: 'Caveat, "Segoe Print", cursive',
  body: 'Newsreader, Georgia, serif',
  ui: 'system-ui, sans-serif',
  mono: 'ui-monospace, "SFMono-Regular", Consolas, monospace'
} satisfies Pick<Theme, 'heading' | 'body' | 'ui' | 'mono'>;

export const typographySizes = {
  title: 49, subtitle: 23, annotation: 25, body: 22, caption: 20, metadata: 13
} as const;

export const drawing = {
  width: 960,
  height: 520,
  margin: 44,
  gridSize: 24,
  strokeWidth: 1.65,
  roughness: 0.85,
  hatchGap: 7
} as const;

export const themes: Readonly<Record<ThemeName, Readonly<Theme>>> = {
  paper: {
    paper: '#faf7ed', surface: '#fffdf5', ink: '#242b24', muted: '#535c51',
    grid: '#e5e9dd', rule: '#b3b9ab', red: '#a43831', blue: '#275c79',
    green: '#3c6248', highlight: '#f0d47a', wash: '#f9edbd',
    blueWash: '#e2edf0', redWash: '#f6e2d9', greenWash: '#e4ebd8', ...typography
  },
  night: {
    paper: '#242924', surface: '#2b332d', ink: '#f6eee0', muted: '#c4c9bd',
    grid: '#34433b', rule: '#646f63', red: '#ffac9e', blue: '#a8d7f0',
    green: '#c4e0b5', highlight: '#736022', wash: '#48432e',
    blueWash: '#293e50', redWash: '#503435', greenWash: '#344738', ...typography
  },
  blueprint: {
    paper: '#eef5fa', surface: '#f8fbff', ink: '#193650', muted: '#405b72',
    grid: '#dce8f1', rule: '#9ab3c8', red: '#9b3646', blue: '#175e95',
    green: '#31664d', highlight: '#f7db83', wash: '#f7ecc2',
    blueWash: '#d6e8fa', redWash: '#f5dce1', greenWash: '#dcecdf', ...typography
  }
};

export function isThemeName(value: unknown): value is ThemeName {
  return typeof value === 'string' && Object.hasOwn(themes, value);
}

/** Color tokens a custom theme can set, as `#rgb` or `#rrggbb`. */
export const themeColorTokens = [
  'paper', 'surface', 'ink', 'muted', 'grid', 'rule', 'red', 'blue', 'green',
  'highlight', 'wash', 'blueWash', 'redWash', 'greenWash'
] as const satisfies readonly (keyof Theme)[];
/** Font stacks a custom theme can set. Only Caveat and Newsreader are embedded in exports. */
export const themeFontTokens = ['heading', 'body', 'ui', 'mono'] as const satisfies readonly (keyof Theme)[];

/** Line and paper style tokens, with their allowed ranges. */
export const themeStyleTokens = {
  gridSize: [8, 64], strokeWidth: [0.5, 4], roughness: [0, 3], hatchGap: [3, 24], cornerRadius: [0, 32],
  headingScale: [0.5, 1.5], bodyScale: [0.5, 1.5]
} as const satisfies Partial<Record<keyof Theme, readonly [number, number]>>;
export const themeBackgrounds = ['grid', 'dots', 'ruled', 'plain'] as const satisfies readonly ThemeBackground[];
export const themeMarkers = ['highlight', 'underline', 'none'] as const satisfies readonly ThemeMarker[];
export const themeIconStyles = ['color', 'outline'] as const satisfies readonly ThemeIconStyle[];

export type ThemeColorToken = typeof themeColorTokens[number];
export type ThemeFontToken = typeof themeFontTokens[number];

/** A custom theme: a built-in base plus the tokens it overrides. */
export type ThemeSource = Partial<Theme> & { extends?: ThemeName };

const hexColor = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
// Font stacks end up in SVG attributes and CSS custom properties, so keep them to plain names.
const fontStack = /^[\p{L}\p{N} ,"'_.-]{1,200}$/u;

/**
 * Validate a custom theme from JSON or code and complete it from its base theme.
 * `extends` names the built-in base and defaults to `paper`. Unknown keys are rejected.
 */
export function parseTheme(value: unknown): Readonly<Theme> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError('Theme must be an object');
  }
  const input = value as Record<string, unknown>;
  const base = input.extends ?? 'paper';
  if (!isThemeName(base)) {
    throw new TypeError(`extends must be one of ${Object.keys(themes).join(', ')}`);
  }
  const theme: Theme = { ...themes[base] };
  for (const [key, token] of Object.entries(input)) {
    if (key === 'extends') continue;
    if ((themeColorTokens as readonly string[]).includes(key)) {
      if (typeof token !== 'string' || !hexColor.test(token.trim())) {
        throw new TypeError(`${key} must be a hex color such as #1f2a44`);
      }
      const hex = token.trim().toLowerCase();
      theme[key as ThemeColorToken] = hex.length === 4
        ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}` : hex;
    } else if ((themeFontTokens as readonly string[]).includes(key)) {
      if (typeof token !== 'string' || !fontStack.test(token.trim())) {
        throw new TypeError(`${key} must be a font stack such as "Inter, sans-serif"`);
      }
      theme[key as ThemeFontToken] = token.trim();
    } else if (key === 'background') {
      if (!(themeBackgrounds as readonly unknown[]).includes(token)) {
        throw new TypeError(`background must be one of ${themeBackgrounds.join(', ')}`);
      }
      theme.background = token as ThemeBackground;
    } else if (key === 'marker') {
      if (!(themeMarkers as readonly unknown[]).includes(token)) {
        throw new TypeError(`marker must be one of ${themeMarkers.join(', ')}`);
      }
      theme.marker = token as ThemeMarker;
    } else if (key === 'iconStyle') {
      if (!(themeIconStyles as readonly unknown[]).includes(token)) {
        throw new TypeError(`iconStyle must be one of ${themeIconStyles.join(', ')}`);
      }
      theme.iconStyle = token as ThemeIconStyle;
    } else if (Object.hasOwn(themeStyleTokens, key)) {
      const [min, max] = themeStyleTokens[key as keyof typeof themeStyleTokens];
      if (typeof token !== 'number' || !Number.isFinite(token) || token < min || token > max) {
        throw new TypeError(`${key} must be a number from ${min} to ${max}`);
      }
      theme[key as keyof typeof themeStyleTokens] = token;
    } else {
      throw new TypeError(`Unknown theme token "${key}". Use extends, ${[
        ...themeColorTokens, ...themeFontTokens, 'marker', 'iconStyle', 'background', ...Object.keys(themeStyleTokens)
      ].join(', ')}`);
    }
  }
  return Object.freeze(theme);
}

function luminance(hex: string) {
  const channels = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

/** WCAG 2 contrast ratio between two `#rrggbb` colors. */
export function contrastRatio(foreground: string, background: string) {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

export type ThemeContrastCheck = {
  foreground: ThemeColorToken;
  background: ThemeColorToken;
  ratio: number;
  minimum: number;
  ok: boolean;
};

const textTokens = ['ink', 'muted', 'red', 'blue', 'green'] as const;
const textBackgrounds = ['paper', 'surface', 'wash', 'blueWash', 'redWash', 'greenWash'] as const;

/**
 * Check every color pair that Fieldnotes draws text with against WCAG AA (4.5:1).
 * Text tokens sit on paper, cards and washes; headings sit on the highlight marker.
 */
export function checkThemeContrast(theme: Pick<Theme, ThemeColorToken | 'marker'>): ThemeContrastCheck[] {
  const pairs: [ThemeColorToken, ThemeColorToken][] = [
    ...textTokens.flatMap(fg => textBackgrounds.map(bg => [fg, bg] as [ThemeColorToken, ThemeColorToken])),
    // Only the highlighter marker puts text on the highlight color.
    ...(theme.marker === undefined || theme.marker === 'highlight' ? [['ink', 'highlight'] as [ThemeColorToken, ThemeColorToken]] : [])
  ];
  return pairs.map(([foreground, background]) => {
    const ratio = contrastRatio(theme[foreground], theme[background]);
    return { foreground, background, ratio: Math.floor(ratio * 100) / 100, minimum: 4.5, ok: ratio >= 4.5 };
  });
}
