// Draws a part in grey, from its drawing in the library of LDraw: seen from above and from the side, as in the building instructions.
import { type Move, type Shapes, put } from './shapes.ts';

/** In shades of grey: what each point has, from 0 (black) to 254, or `CLEAR` where there is nothing. */
export interface Picture {
  width: number;
  height: number;
  shades: Uint8Array;
}
export const CLEAR = 255;

/** From the front right and from above, without perspective: right, down, and towards the one who looks. In LDraw, y goes down. */
const [TURN, TILT] = [Math.PI / 4, Math.PI / 6];
const VIEW: Move = [
  Math.cos(TURN), 0, Math.sin(TURN),
  Math.sin(TURN) * Math.sin(TILT), Math.cos(TILT), -Math.cos(TURN) * Math.sin(TILT),
  Math.sin(TURN) * Math.cos(TILT), -Math.sin(TILT), -Math.cos(TURN) * Math.cos(TILT),
  0, 0, 0,
];
/** Where the light comes from, once in front of the eye; its length is 1. */
const LIGHT = [-0.4, -0.77, 0.497];
const [DARKEST, LIGHTEST, EDGE] = [92, 214, 48];
/** Each point is drawn so many times across, then blended: slanted edges look smooth. */
const FINE = 3;
/** How much an edge is brought forward, so that the faces it bounds do not hide it. */
const NEAR = FINE * 1.2;

/** How much light a face gets. `across`: twice its area as it is seen. */
function shadeOf([ax, ay, az, bx, by, bz, cx, cy, cz]: number[], across: number): number {
  const normal = [(by - ay) * (cz - az) - (bz - az) * (cy - ay), (bz - az) * (cx - ax) - (bx - ax) * (cz - az), across];
  // A face is lit from both sides: many drawings do not say which one is outside.
  const length = Math.hypot(...normal) * Math.sign(across);
  const lit = Math.max(0, normal.reduce((sum, value, i) => sum + value / length * LIGHT[i], 0));
  return Math.round(DARKEST + (LIGHTEST - DARKEST) * lit);
}

/** The first and the last point whose middle is between these values. */
const pointsBetween = (values: number[], size: number): [number, number] =>
  [Math.max(0, Math.ceil(Math.min(...values) - 0.5)), Math.min(size - 1, Math.floor(Math.max(...values) - 0.5))];

class Canvas {
  readonly width: number;
  readonly height: number;
  readonly shades: Uint8Array;
  readonly #depths: Float32Array;

  constructor(width: number, height: number) {
    [this.width, this.height] = [width, height];
    this.shades = new Uint8Array(width * height).fill(CLEAR);
    this.#depths = new Float32Array(width * height).fill(-Infinity);
  }

  #dot(x: number, y: number, depth: number, shade: number): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const at = y * this.width + x;
    if (depth < this.#depths[at]) return;
    this.#depths[at] = depth;
    this.shades[at] = shade;
  }

  face(corners: number[]): void {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = corners;
    const across = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(across) < 1e-9) return;
    const shade = shadeOf(corners, across);
    const [left, right] = pointsBetween([ax, bx, cx], this.width);
    const [top, bottom] = pointsBetween([ay, by, cy], this.height);
    for (let y = top; y <= bottom; y++)
      for (let x = left; x <= right; x++) {
        const [px, py] = [x + 0.5 - ax, y + 0.5 - ay];
        const u = (px * (cy - ay) - py * (cx - ax)) / across;
        const v = (py * (bx - ax) - px * (by - ay)) / across;
        if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) this.#dot(x, y, az + u * (bz - az) + v * (cz - az), shade);
      }
  }

  edge([ax, ay, az, bx, by, bz]: number[]): void {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
    for (let i = 0; i <= steps; i++) {
      const [x, y, z] = [ax + (bx - ax) * i / steps, ay + (by - ay) * i / steps, az + (bz - az) * i / steps + NEAR];
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) this.#dot(Math.floor(x) + dx, Math.floor(y) + dy, z, EDGE);
    }
  }

  /** The same, `FINE` times smaller: a point is clear when most of it is. */
  blended(): Picture {
    const [width, height] = [this.width / FINE, this.height / FINE];
    const shades = new Uint8Array(width * height).fill(CLEAR);
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        let [sum, count] = [0, 0];
        for (let i = 0; i < FINE * FINE; i++) {
          const shade = this.shades[(y * FINE + Math.floor(i / FINE)) * this.width + x * FINE + i % FINE];
          if (shade === CLEAR) continue;
          sum += shade;
          count++;
        }
        if (count * 2 > FINE * FINE) shades[y * width + x] = Math.round(sum / count);
      }
    return { width, height, shades };
  }
}

/** Seen from the eye: each three numbers are the place on the picture, and how near it is. */
function seen(points: number[]): number[] {
  const out: number[] = [];
  put(out, points, VIEW);
  return out;
}

/** Whether the edge is on the outline: what is on both sides of it is seen on the same side. */
function isOutline([ax, ay, , bx, by, , cx, cy, , dx, dy]: number[]): boolean {
  const side = (x: number, y: number) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  return side(cx, cy) * side(dx, dy) > 0;
}

/** Where the picture starts, and how large it is, before it is drawn. */
function frameOf(faces: number[]): { left: number; top: number; across: number; down: number } {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let at = 0; at < faces.length; at += 3) {
    left = Math.min(left, faces[at]);
    right = Math.max(right, faces[at]);
    top = Math.min(top, faces[at + 1]);
    bottom = Math.max(bottom, faces[at + 1]);
  }
  return { left, top, across: right - left, down: bottom - top };
}

/** The picture of a part, whose longest side has `side` points; null when it has no face. */
export function pictureOf(shapes: Shapes, side: number): Picture | null {
  if (!shapes.faces.length) return null;
  const [faces, edges, outlines] = [seen(shapes.faces), seen(shapes.edges), seen(shapes.outlines)];
  const { left, top, across, down } = frameOf(faces);
  const scale = (side - 2) * FINE / Math.max(across, down, 1e-6);
  const canvas = new Canvas((Math.ceil(across * scale / FINE - 1e-6) + 2) * FINE, (Math.ceil(down * scale / FINE - 1e-6) + 2) * FINE);
  const starts = [left, top, 0];
  const placed = (points: number[]) => points.map((value, i) => (value - starts[i % 3]) * scale + (i % 3 === 2 ? 0 : FINE));
  const flat = placed(faces);
  for (let at = 0; at < flat.length; at += 9) canvas.face(flat.slice(at, at + 9));
  const lines = placed(edges);
  for (let at = 0; at < lines.length; at += 6) canvas.edge(lines.slice(at, at + 6));
  const bounds = placed(outlines);
  for (let at = 0; at < bounds.length; at += 12) {
    const bound = bounds.slice(at, at + 12);
    if (isOutline(bound)) canvas.edge(bound);
  }
  return canvas.blended();
}
