export type ThemeName = 'paper' | 'night' | 'blueprint';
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
