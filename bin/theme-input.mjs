import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { checkThemeContrast, isThemeName, parseTheme, themes } from '../lib/core.js';

/** Resolve a built-in theme name or a path to a theme JSON file. */
export async function readTheme(reference) {
  if (isThemeName(reference)) return { name: reference, theme: themes[reference] };
  if (!/\.json$/i.test(reference) && !/[\\/]/.test(reference)) {
    throw new Error(`Unknown theme "${reference}". Use ${Object.keys(themes).join(', ')} or a path to a .json theme file.`);
  }
  const file = resolve(reference);
  try {
    return { file, theme: parseTheme(JSON.parse((await readFile(file, 'utf8')).replace(/^﻿/, ''))) };
  } catch (error) {
    throw new Error(`${reference}: ${error.message}`, { cause: error });
  }
}

export function contrastFailures(theme) {
  return checkThemeContrast(theme).filter(check => !check.ok);
}

export const describeFailure = ({ foreground, background, ratio, minimum }) =>
  `${foreground} on ${background} has contrast ${ratio}:1, below ${minimum}:1`;
