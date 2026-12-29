// The code as the parser of Vite reads it: TypeScript 7 no longer gives one that a program calls, and this one is already here.
import { globSync, readFileSync } from 'node:fs';
import { parseSync } from 'vite';

/** A piece of the code: what it is, where it starts and ends in the text, and what it holds, under names of its own. */
export type Piece = { type: string; start: number; end: number; [holds: string]: unknown };
export type Read = {
  file: string;
  text: string;
  /** The same text with a blank in place of each character of a comment. */
  bare: string;
  whole: Piece;
  comments: { value: string; start: number }[];
  lineAt: (place: number) => number;
};

/** What is written by hand in these files, without what a program writes. */
export const written = (pattern: string | string[]): string[] =>
  globSync(pattern).filter((file) => !/\.gen\.ts$|\.d\.ts$/.test(file)).sort();

/** `text`: what the file holds, when it is not on the disk. */
export function read(file: string, text = readFileSync(file, 'utf8')): Read {
  const { program, comments, errors } = parseSync(file, text);
  if (errors.length) throw new Error(`${file} cannot be read: ${errors[0].message}\n${errors[0].codeframe ?? ''}`);
  const starts = [0, ...[...text.matchAll(/\n/g)].map(({ index }) => index + 1)];
  let bare = '';
  let from = 0;
  for (const { start, end } of comments) {
    bare += text.slice(from, start) + text.slice(start, end).replace(/[^\n]/g, ' ');
    from = end;
  }
  /** Halving the lines until one is left. */
  const lineAt = (place: number) => {
    let [low, high] = [0, starts.length];
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (starts[middle] <= place) low = middle; else high = middle;
    }
    return low + 1;
  };
  return { file, text, bare: bare + text.slice(from), whole: program as unknown as Piece, comments, lineAt };
}

const isPiece = (one: unknown): one is Piece => typeof one === 'object' && one !== null && typeof (one as Piece).type === 'string';

/** Each rule goes through every file: what a piece holds is looked for once. */
const held = new WeakMap<Piece, Piece[]>();

/** What a piece holds, one level down. */
export function inside(piece: Piece): Piece[] {
  const known = held.get(piece);
  if (known) return known;
  const found: Piece[] = [];
  for (const name in piece) {
    const one = piece[name];
    if (Array.isArray(one)) found.push(...one.filter(isPiece));
    else if (isPiece(one)) found.push(one);
  }
  held.set(piece, found);
  return found;
}

/** Goes through a piece and all it holds; `around` are those it is in, the nearest last. */
export function through(piece: Piece, see: (piece: Piece, around: Piece[]) => void, around: Piece[] = []): void {
  see(piece, around);
  around.push(piece);
  for (const one of inside(piece)) through(one, see, around);
  around.pop();
}
