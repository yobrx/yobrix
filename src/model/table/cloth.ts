// The table without its parts: each circle is filled with a piece of the table from beside it, that goes on with what is around.
import type { PhotoSize, Spot } from './table.ts';

/** The dots of a photo: red, green, blue and what is not used, one after the other. */
export interface Dots extends PhotoSize { data: Uint8ClampedArray }
type Circle = Pick<Spot, 'x' | 'y' | 'reach'>;
interface Sample { x: number; y: number; far: number }

/** Where one looks at what is around a circle: in so many directions, and at these distances, in times its reach. */
const WAYS = 40;
const FARS = [1.04, 1.12, 1.2];
/** How finely, and how far, a piece of table is looked for, in times the reach. */
const STEP = 0.3;
const AWAY = 9;
const COLOURS = [0, 1, 2];
/** What is taken off with a part, in times its reach: its shadow. */
export const SHADOW = 1.05;

const RING: Sample[] = Array.from({ length: WAYS }, (_, i) => (i * 2 * Math.PI) / WAYS)
  .flatMap((way) => FARS.map((far) => ({ x: Math.cos(way) * far, y: Math.sin(way) * far, far })));

const isIn = (x: number, y: number, circles: Circle[]): boolean => circles.some((one) => Math.hypot(one.x - x, one.y - y) < one.reach);
const placeOf = ({ width, height }: PhotoSize, x: number, y: number): number =>
  (Math.min(height - 1, Math.max(0, Math.round(y))) * width + Math.min(width - 1, Math.max(0, Math.round(x)))) * 4;

/** What is seen of the table around a circle; the parts that are still there tell nothing. */
const around = (circle: Circle, others: Circle[], { width, height }: PhotoSize): Sample[] =>
  RING.map(({ x, y, far }) => ({ x: circle.x + x * circle.reach, y: circle.y + y * circle.reach, far }))
    .filter(({ x, y }) => x >= 0 && y >= 0 && x < width && y < height && !isIn(x, y, others));

/** How far to go for the piece of table that is the most like what is around; `null` when there is none. */
function bestWay(dots: Dots, circle: Circle, others: Circle[], seen: Sample[]): { x: number; y: number } | null {
  const room = circle.reach * FARS.at(-1)!;
  const step = circle.reach * STEP;
  const steps = Array.from({ length: 2 * Math.round(AWAY / STEP) + 1 }, (_, i) => (i - Math.round(AWAY / STEP)) * step);
  let best = { way: null as { x: number; y: number } | null, unlike: Infinity };
  for (const dy of steps) {
    for (const dx of steps) {
      const [x, y] = [circle.x + dx, circle.y + dy];
      if (x < room || y < room || x > dots.width - room || y > dots.height - room) continue;
      if ([circle, ...others].some((one) => Math.hypot(one.x - x, one.y - y) < one.reach + room)) continue;
      let unlike = 0;
      for (const at of seen) {
        const [here, there] = [placeOf(dots, at.x, at.y), placeOf(dots, at.x + dx, at.y + dy)];
        for (const colour of COLOURS) unlike += (dots.data[here + colour] - dots.data[there + colour]) ** 2;
        if (unlike >= best.unlike) break;
      }
      if (unlike < best.unlike) best = { way: { x: Math.round(dx), y: Math.round(dy) }, unlike };
    }
  }
  return best.way;
}

/** Fills a circle. The light is not the same everywhere on a table: what differs around is spread inside. */
function fill(dots: Dots, circle: Circle, seen: Sample[], way: { x: number; y: number } | null): void {
  const { width, height, data } = dots;
  const { x: left, y: top, reach } = circle;
  const from = (x: number, y: number) => (way ? placeOf(dots, x + way.x, y + way.y) : -1);
  const wrong = seen.map(({ x, y }) => {
    const [here, there] = [placeOf(dots, x, y), from(x, y)];
    return COLOURS.map((colour) => data[here + colour] - (there < 0 ? 0 : data[there + colour]));
  });
  for (let y = Math.max(0, Math.ceil(top - reach)); y <= Math.min(height - 1, top + reach); y++) {
    for (let x = Math.max(0, Math.ceil(left - reach)); x <= Math.min(width - 1, left + reach); x++) {
      if (Math.hypot(x - left, y - top) > reach) continue;
      const near = seen.map((at) => 1 / ((at.x - x) ** 2 + (at.y - y) ** 2 + 1));
      const all = near.reduce((sum, one) => sum + one, 0);
      const [here, there] = [placeOf(dots, x, y), from(x, y)];
      for (const colour of COLOURS) {
        const spread = near.reduce((sum, one, i) => sum + one * wrong[i][colour], 0) / all;
        data[here + colour] = (there < 0 ? 0 : data[there + colour]) + spread;
      }
    }
  }
}

/**
 * Takes every part off the photo, in place: the smallest first, which leaves room for what the others need.
 * It stops after each one, for a page that has something else to do.
 */
export function* clearTable(dots: Dots, circles: Circle[]): Generator<void> {
  const left = circles.map((circle) => ({ ...circle, reach: circle.reach * SHADOW })).sort((one, other) => one.reach - other.reach);
  for (let circle = left.shift(); circle; circle = left.shift()) {
    const seen = around(circle, left, dots);
    if (seen.length) fill(dots, circle, seen, bestWay(dots, circle, left, seen));
    yield;
  }
}
