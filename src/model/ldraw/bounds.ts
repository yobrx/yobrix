// The box around a part, from its drawing in the library of LDraw. A drawing is made of points and of other drawings, turned and moved.
type Point = [number, number, number];
interface Bounds {
  min: Point;
  max: Point;
}

/** A drawing within another: where it is moved, then the nine numbers that turn it. */
interface Reference {
  move: number[];
  file: string;
}
interface Drawing {
  /** x, y, z, x, y, z... */
  points: number[];
  references: Reference[];
}

/** Gives the text of a drawing, by its path in the library, in small letters: `parts/3001.dat`. */
export type ReadDrawing = (file: string) => string | undefined;

const EPSILON = 1e-4;
/** Against drawings that would hold themselves. */
const DEPTH = 40;
/** The unit of LDraw. */
const MM = 0.4;

function drawingOf(text: string): Drawing {
  const drawing: Drawing = { points: [], references: [] };
  for (const line of text.split('\n')) {
    const words = line.trim().split(/\s+/);
    const numbers = (end: number) => words.slice(2, end).map(Number);
    if (words[0] === '1' && words.length >= 15) drawing.references.push({ move: numbers(14), file: words.slice(14).join(' ') });
    else if (words[0] === '3' && words.length >= 11) drawing.points.push(...numbers(11));
    else if (words[0] === '4' && words.length >= 14) drawing.points.push(...numbers(14));
  }
  return drawing;
}

/** Whether it is turned by quarters only. */
function isSquare(move: number[]): boolean {
  const isSet = (row: number, column: number) => Math.abs(move[3 + row * 3 + column]) > EPSILON;
  const three = [0, 1, 2];
  return three.every((i) => three.filter((j) => isSet(i, j)).length === 1 && three.filter((j) => isSet(j, i)).length === 1);
}

function moved(points: number[], [tx, ty, tz, a, b, c, d, e, f, g, h, i]: number[]): number[] {
  const out = new Array<number>(points.length);
  for (let at = 0; at < points.length; at += 3) {
    const [x, y, z] = [points[at], points[at + 1], points[at + 2]];
    out[at] = a * x + b * y + c * z + tx;
    out[at + 1] = d * x + e * y + f * z + ty;
    out[at + 2] = g * x + h * y + i * z + tz;
  }
  return out;
}

const cornersOf = ({ min, max }: Bounds): number[] =>
  [min[0], max[0]].flatMap((x) => [min[1], max[1]].flatMap((y) => [min[2], max[2]].flatMap((z) => [x, y, z])));

/** Widens a box so that it holds these points too. */
function widen(box: Bounds | null, points: number[]): Bounds | null {
  if (!points.length) return box;
  const { min, max } = box ?? { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  points.forEach((value, i) => {
    if (value < min[i % 3]) min[i % 3] = value;
    if (value > max[i % 3]) max[i % 3] = value;
  });
  return { min, max };
}

const rounded = (value: number): number => Math.round(value * 1000) / 1000;

/** Takes out the points that are there several times: a stud repeats most of its own. */
function distinct(points: number[]): number[] {
  const seen = new Set<string>();
  const out: number[] = [];
  for (let at = 0; at < points.length; at += 3) {
    const [x, y, z] = points.slice(at, at + 3);
    const key = `${rounded(x)},${rounded(y)},${rounded(z)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(x, y, z);
  }
  return out;
}

/** Measures the parts of a library. What was measured once is kept: the same stud is in nearly all of them. */
export class Measurer {
  readonly #read: ReadDrawing;
  readonly #drawings = new Map<string, Drawing | null>();
  readonly #bounds = new Map<string, Bounds | null>();
  readonly #points = new Map<string, number[]>();

  constructor(read: ReadDrawing) {
    this.#read = read;
  }

  /** Millimetres, the longest first; null when nothing is drawn. */
  measure(file: string): [number, number, number] | null {
    const box = this.#boundsOf(file, 0);
    if (!box) return null;
    const [length, width, height] = box.max.map((end, i) => (end - box.min[i]) * MM).sort((a, b) => b - a);
    return [length, width, height];
  }

  #drawing(file: string): Drawing | null {
    let drawing = this.#drawings.get(file);
    if (drawing === undefined) {
      const text = this.#read(file);
      drawing = text === undefined ? null : drawingOf(text);
      this.#drawings.set(file, drawing);
    }
    return drawing;
  }

  /** The path of a drawing that another one names. The finest ones, in `48/` and `8/`, are read in their plain version. */
  #find(name: string): string | undefined {
    const file = name.replaceAll('\\', '/').toLowerCase().trim();
    const plain = file.replace(/^(48|8)\//, '');
    return [`parts/${file}`, `p/${file}`, `p/${plain}`, `parts/${plain}`].find((one) => this.#drawing(one));
  }

  #boundsOf(file: string, depth: number): Bounds | null {
    const known = this.#bounds.get(file);
    if (known !== undefined) return known;
    const drawing = this.#drawing(file);
    if (!drawing || depth > DEPTH) return null;
    let box = widen(null, drawing.points);
    for (const { move, file: name } of drawing.references) {
      const inner = this.#find(name);
      if (inner) box = widen(box, this.#seen(inner, move, depth + 1));
    }
    this.#bounds.set(file, box);
    return box;
  }

  /** The points that tell how far an inner drawing goes. The corners of its box are enough when it is turned by quarters, and only then. */
  #seen(file: string, move: number[], depth: number): number[] {
    if (!isSquare(move)) return moved(this.#pointsOf(file, depth), move);
    const box = this.#boundsOf(file, depth);
    return box ? moved(cornersOf(box), move) : [];
  }

  #pointsOf(file: string, depth: number): number[] {
    const known = this.#points.get(file);
    if (known) return known;
    const drawing = this.#drawing(file);
    if (!drawing || depth > DEPTH) return [];
    const all = [...drawing.points];
    for (const { move, file: name } of drawing.references) {
      const inner = this.#find(name);
      if (inner) for (const value of moved(this.#pointsOf(inner, depth + 1), move)) all.push(value);
    }
    const points = distinct(all);
    this.#points.set(file, points);
    return points;
  }
}
