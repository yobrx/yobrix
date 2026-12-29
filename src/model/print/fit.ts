// How large things are on a label, in millimetres: the letters of its title, and the pictures of its parts, as large as they all hold.
import type { Area } from './faces.ts';

/** The least height of a number that one still reads, and the most it needs. */
const [LEAST_NUMBER, MOST_NUMBER] = [1.5, 5];
const LEAST_LETTERS = 1.5;
const LEAST_TILE = 3;
const STEP = 0.1;
/** Between two lines of letters. */
export const LINE = 1.15;
/** The most of a label that its title takes, when there are parts under it. */
const MOST_TITLE = 0.4;

const between = (value: number, least: number, most: number): number => Math.max(least, Math.min(most, value));

/** About how wide a letter is, for one of a height of 1: enough to know when a line is full. Arial, in bold. */
function widthOf(letter: string): number {
  if (/[iljtfrI.,:;'’!|()/ \-1]/.test(letter)) return 0.36;
  if (/[mwMW%@—…]/.test(letter)) return 0.9;
  return /[A-Z×+=&]/.test(letter) ? 0.72 : 0.6;
}
const textWidth = (text: string): number => [...text].reduce((sum, letter) => sum + widthOf(letter), 0);

/** The lines of a text in letters of this height. Null when a word is wider than the room there is. */
function linesOf(text: string, font: number, width: number): string[] | null {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ').filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (textWidth(word) * font > width) return null;
    if (textWidth(next) * font > width) lines.push(line);
    line = textWidth(next) * font > width ? word : next;
  }
  return line ? [...lines, line] : lines;
}

export interface Title {
  /** The height of its letters. */
  font: number;
  /** Beside the badge. */
  lines: string[];
  height: number;
}

/** The room of a badge, in heights of its letters. */
export const badgeWidth = (code: string, hasSymbol: boolean): number =>
  (code || hasSymbol ? textWidth(code) + (hasSymbol ? 1.35 : 0) + 1.2 : 0);

/** The title in the largest letters that hold, from `most` down. */
function titleIn(area: Area, name: string, badge: number, most: number): Title {
  for (let font = most; ; font = Math.max(LEAST_LETTERS, font * 0.95)) {
    const lines = linesOf(name, font, area.width - badge * font);
    const height = Math.max(1, lines?.length ?? 1) * font * LINE + (badge ? font * 0.3 : 0);
    if (lines && height <= area.height && badge * font <= area.width) return { font, lines, height };
    if (font <= LEAST_LETTERS) return { font, lines: lines ?? [name], height };
  }
}

export interface Strip {
  /** The height of its letters. */
  font: number;
  height: number;
}
/** The height of a line of badges, and what is left between two of them, in heights of letters. */
export const [BADGE_LINE, BADGE_GAP] = [1.8, 0.4];

/** A line of words and badges, on as many lines as it takes, in letters that leave it at most `share` of the height. */
export function stripIn({ width, height }: Area, words: string, badges: number[], share: number): Strip {
  const small = Math.min(width, height);
  const room = width - 2 * between(small * 0.03, 0.6, 3);
  for (let font = between(small / 12, LEAST_LETTERS, 14); ; font = Math.max(LEAST_LETTERS, font * 0.95)) {
    let [lines, used] = [1, 0];
    for (const wide of [textWidth(words), ...badges]) {
      const next = (wide + BADGE_GAP) * font;
      if (used && used + next > room) [lines, used] = [lines + 1, 0];
      used += next;
    }
    const strip = { font, height: (lines * BADGE_LINE + BADGE_GAP) * font };
    if (strip.height <= height * share || font <= LEAST_LETTERS) return strip;
  }
}

export interface Grid {
  /** The side of a picture with its number. */
  tile: number;
  columns: number;
  withNumbers: boolean;
  /** Even the smallest ones do not all hold. */
  isTooFull: boolean;
}

export const pictureSide = (tile: number): number => tile * 0.8;
export const numberFont = (tile: number): number => Math.max(LEAST_NUMBER, Math.min(MOST_NUMBER, tile * 0.24));
export const tileHeight = (tile: number, withNumbers: boolean): number => pictureSide(tile) + (withNumbers ? numberFont(tile) * LINE : 0);

/** `wide`: the width of the longest number, in heights of its letters. */
function gridOf(count: number, { width, height }: Area, most: number, wide: number, withNumbers: boolean): Grid | null {
  for (let tile = most; tile >= LEAST_TILE - 1e-9; tile -= STEP) {
    const column = withNumbers ? Math.max(tile, numberFont(tile) * wide + 0.4) : tile;
    const columns = Math.floor((width + 1e-6) / column);
    const rows = Math.ceil(count / columns);
    if (columns && rows * tileHeight(tile, withNumbers) <= height) return { tile, columns, withNumbers, isTooFull: false };
  }
  return null;
}

/** The numbers are only left out when the smallest pictures do not hold with them. */
function tilesIn(numbers: string[], area: Area, most: number, withNumbers: boolean): Grid {
  const wide = Math.max(...numbers.map(textWidth));
  return (withNumbers ? gridOf(numbers.length, area, most, wide, true) : null)
    ?? gridOf(numbers.length, area, most, 0, false)
    ?? { tile: LEAST_TILE, columns: Math.max(1, Math.floor(area.width / LEAST_TILE)), withNumbers: false, isTooFull: true };
}

export interface Fitted {
  /** White all around. */
  pad: number;
  title: Title | null;
  grid: Grid | null;
}

export interface ToFit {
  name: string;
  /** Its room, in heights of letters: see `badgeWidth`. */
  badge: number;
  /** The numbers under the pictures; empty when there is no picture. */
  numbers: string[];
  withNumbers: boolean;
  /** The largest letters: those of a title with parts under it, and those of a title that is alone. */
  most: number;
  mostAlone: number;
}

/** How the title and the pictures share a label, or a cell of a plan. */
export function fitted({ width, height }: Area, { name, badge, numbers, withNumbers, most, mostAlone }: ToFit): Fitted {
  const small = Math.min(width, height);
  const pad = between(small * 0.03, 0.6, 3);
  const inside = { width: width - 2 * pad, height: height - 2 * pad };
  const hasTitle = !!(name || badge);
  if (!numbers.length) return { pad, title: hasTitle ? titleIn(inside, name, badge, mostAlone) : null, grid: null };
  const title = hasTitle
    ? titleIn({ width: inside.width, height: inside.height * MOST_TITLE }, name, badge, between(small / 14, 2.2, most)) : null;
  const left = { width: inside.width, height: inside.height - (title ? title.height + pad / 2 : 0) };
  return { pad, title, grid: tilesIn(numbers, left, Math.max(6, small * 0.6), withNumbers) };
}
