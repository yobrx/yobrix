// What a part is made of, from its drawing in the library of LDraw and all the drawings that one names: faces and edges, in one place.
import type { ReadDrawing } from './bounds.ts';

/** Three rows of three to turn, then what to move. */
export type Move = readonly number[];

/** Triangles, edges, and edges that only count when they are on the outline: nine, six and twelve numbers each. */
export interface Shapes {
  faces: number[];
  edges: number[];
  outlines: number[];
}
type Lines = Shapes & { inner: { file: string; move: Move }[] };

const DEPTH = 40;
const STILL: Move = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];

function linesOf(text: string): Lines {
  const lines: Lines = { faces: [], edges: [], outlines: [], inner: [] };
  for (const line of text.split('\n')) {
    const words = line.trim().split(/\s+/);
    if (!/^[1-5]$/.test(words[0])) continue;
    const numbers = words.slice(2, 14).map(Number);
    if (words[0] === '1') lines.inner.push({ file: words.slice(14).join(' '), move: [...numbers.slice(3), ...numbers.slice(0, 3)] });
    else if (words[0] === '2') lines.edges.push(...numbers.slice(0, 6));
    else if (words[0] === '3') lines.faces.push(...numbers.slice(0, 9));
    // A face with four corners is two triangles.
    else if (words[0] === '4') lines.faces.push(...numbers.slice(0, 9), ...numbers.slice(6, 12), ...numbers.slice(0, 3));
    else lines.outlines.push(...numbers);
  }
  return lines;
}

/** Puts points where a move brings them, after those that are there. */
export function put(to: number[], points: number[], [a, b, c, d, e, f, g, h, i, tx, ty, tz]: Move): void {
  for (let at = 0; at + 2 < points.length; at += 3) {
    const [x, y, z] = [points[at], points[at + 1], points[at + 2]];
    to.push(a * x + b * y + c * z + tx, d * x + e * y + f * z + ty, g * x + h * y + i * z + tz);
  }
}

/** A move made of two: the inner one, then the outer one. */
function within(outer: Move, inner: Move): Move {
  const [columns, end]: [number[], number[]] = [[], []];
  // The columns of the inner move are three points to turn, and its end one to turn and to move.
  put(columns, [0, 1, 2].flatMap((column) => [inner[column], inner[column + 3], inner[column + 6]]), [...outer.slice(0, 9), 0, 0, 0]);
  put(end, inner.slice(9), outer);
  return [...[0, 1, 2].flatMap((row) => [columns[row], columns[row + 3], columns[row + 6]]), ...end];
}

export class Shaper {
  readonly #read: ReadDrawing;
  /** Only what many parts share: all of them would fill the memory. */
  readonly #shared = new Map<string, Lines | null>();

  constructor(read: ReadDrawing) {
    this.#read = read;
  }

  shapesOf(file: string): Shapes {
    const shapes: Shapes = { faces: [], edges: [], outlines: [] };
    this.#add(shapes, this.#lines(file), STILL, 0);
    return shapes;
  }

  #lines(file: string): Lines | null {
    const known = this.#shared.get(file);
    if (known !== undefined) return known;
    const text = this.#read(file);
    const lines = text === undefined ? null : linesOf(text);
    if (file.startsWith('p/')) this.#shared.set(file, lines);
    return lines;
  }

  /** What a drawing names. The finest ones, in `48/` and `8/`, are read in their plain version. */
  #named(name: string): Lines | null {
    const file = name.replaceAll('\\', '/').toLowerCase().trim();
    const plain = file.replace(/^(48|8)\//, '');
    for (const one of [`parts/${file}`, `p/${file}`, `p/${plain}`, `parts/${plain}`]) {
      const lines = this.#lines(one);
      if (lines) return lines;
    }
    return null;
  }

  #add(to: Shapes, lines: Lines | null, move: Move, depth: number): void {
    if (!lines || depth > DEPTH) return;
    for (const kind of ['faces', 'edges', 'outlines'] as const) put(to[kind], lines[kind], move);
    for (const { file, move: inner } of lines.inner) this.#add(to, this.#named(file), within(move, inner), depth + 1);
  }
}
