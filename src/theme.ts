export type ThemeName = 'paper' | 'night' | 'blueprint';
export type Theme = { paper: string; ink: string; muted: string; grid: string; red: string; blue: string; green: string; highlight: string; wash: string; blueWash: string; redWash: string; greenWash: string; heading: string; body: string };
const fonts = { heading: 'Caveat, cursive', body: 'Newsreader, Georgia, serif' };
export const themes: Record<ThemeName, Theme> = {
  paper: { paper:'#fffdf7',ink:'#282822',muted:'#66675d',grid:'#dce5e8',red:'#a93235',blue:'#245a84',green:'#366445',highlight:'#f6dd75',wash:'#f9edbd',blueWash:'#e5eff6',redWash:'#f8e3dd',greenWash:'#e6edda',...fonts },
  night: { paper:'#23282c',ink:'#f6eee0',muted:'#c2c5bd',grid:'#38454b',red:'#ff9c91',blue:'#a2d4ff',green:'#b8e4ae',highlight:'#796529',wash:'#48432e',blueWash:'#293e50',redWash:'#503435',greenWash:'#344738',...fonts },
  blueprint: { paper:'#eaf3fb',ink:'#193650',muted:'#47617b',grid:'#c7d9e8',red:'#9b3646',blue:'#175e95',green:'#31664d',highlight:'#f7db83',wash:'#f7ecc2',blueWash:'#d6e8fa',redWash:'#f5dce1',greenWash:'#dcecdf',...fonts }
};
