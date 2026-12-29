// The colours of the boxes, and what is written on them.
import { type COLOURS, type Mark, SHADES } from '../../model/containers/marks.ts';

type Colour = typeof COLOURS[number];
/** The colour itself, then its lightest shade and its darkest. */
const HUES: Record<Colour, [string, string, string]> = {
  blue: ['#1565c0', '#3f97e6', '#0b2a66'],
  red: ['#c62828', '#ec5a52', '#7a0f1c'],
  orange: ['#d96a00', '#dd7710', '#a34600'],
  yellow: ['#f9c700', '#ffe066', '#e0a400'],
  green: ['#2e7d32', '#55a859', '#12431a'],
  grey: ['#546e7a', '#8297a2', '#3d5059'],
  black: ['#2b2523', '#6f635e', '#14100f'],
  purple: ['#6a1b9a', '#a65ad4', '#3f0d60'],
  pink: ['#d81b78', '#ee5aa3', '#8a0f4c'],
};
const DARK_INK = '#222222';
const PALE = 0.16;

/** `part` of the second colour in the first. */
function mixed(first: string, second: string, part: number): string {
  const channel = (at: number) => {
    const [from, to] = [first, second].map((colour) => Number.parseInt(colour.slice(at, at + 2), 16));
    return Math.round(from + (to - from) * part).toString(16).padStart(2, '0');
  };
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

function shadeOf({ colour, shade }: Mark): string | null {
  if (!colour) return null;
  const [own, lightest, darkest] = HUES[colour];
  return shade ? mixed(lightest, darkest, (shade - 1) / (SHADES - 1)) : own;
}

export interface MarkColours {
  ground: string;
  ink: string;
  edge: string;
}

/** Null for a box that was given no colour. */
export function coloursOf(mark: Mark | undefined): MarkColours | null {
  const colour = mark && shadeOf(mark);
  if (!mark || !colour) return null;
  const ink = mark.colour === 'yellow' ? DARK_INK : '#ffffff';
  return mark.isPale ? { ground: mixed('#ffffff', colour, PALE), ink: ink === DARK_INK ? DARK_INK : colour, edge: colour }
    : { ground: colour, ink, edge: colour };
}
