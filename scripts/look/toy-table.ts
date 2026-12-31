// A table with parts on it, for the pictures of the documentation: drawn from the catalogue, so that it is nobody's table. What lies on it is
// known, and so is its file of groups.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import type { Asked, Group } from './groups.ts';
import { type Shelf, takePicture } from './shelf.ts';

const [WIDTH, HEIGHT, ACROSS, DOWN] = [1500, 1000, 7, 4];
const COLOURS = ['#c91a09', '#f2cd37', '#0055bf', '#237841', '#fe8a18', '#a0a5a9', '#f4f4f4', '#582a12', '#36aebf', '#e4cd9e'];
/** One place out of so many gives some of its parts: enough boxes to see how it goes, from each kind. */
const EACH = 5;

/** Always the same numbers, from 0 to 1. */
function chance(seed: number): () => number {
  let now = seed;
  return () => {
    now = (now * 48271) % 2147483647;
    return now / 2147483647;
  };
}

/** The parts of the table, from one to four for a box, in no order. */
function laid({ places }: Shelf, drawings: Map<string, string>, next: () => number): string[] {
  const cells = Map.groupBy([...places].filter(([number, cells]) => cells.length === 1 && drawings.has(number)), ([, [cell]]) => `${cell.container}#${cell.unit}.${cell.cell}`);
  const parts = [...cells.keys()].sort().filter((_, i) => i % EACH === 1)
    .flatMap((key, i) => Array.from({ length: 1 + (i * 3) % 4 }, (_, nth) => cells.get(key)![nth % cells.get(key)!.length][0]));
  return parts.slice(0, ACROSS * DOWN).map((number) => ({ number, rank: next() }))
    .sort((one, other) => one.rank - other.rank).map(({ number }) => number);
}

/** Draws the photo, and says what is on it. */
export async function toyTable(shelf: Shelf, folder: string): Promise<{ photo: string; asked: Asked }> {
  const next = chance(20261231);
  const drawings = await shelf.catalogue.pictures([...shelf.places.keys()]);
  const [wide, high] = [WIDTH / ACROSS, HEIGHT / DOWN];
  const groups: Group[] = [];
  const parts = laid(shelf, drawings, next).map((number, i) => {
    const x = (i % ACROSS + 0.5 + (next() - 0.5) * 0.3) * wide;
    const y = (Math.floor(i / ACROSS) + 0.5 + (next() - 0.5) * 0.3) * high;
    groups.push({ parts: [number], at: [[Math.round(x), Math.round(y), 78]], ...(i % 17 === 9 && { isSure: false }) });
    const picture = `url(${drawings.get(number)})`;
    return `<i style="left:${x}px;top:${y}px;transform:translate(-50%,-50%) rotate(${Math.round(next() * 360)}deg)">
      <b style="background:${picture} center/contain no-repeat,${COLOURS[Math.floor(next() * COLOURS.length)]};mask:${picture} center/contain no-repeat"></b></i>`;
  });
  const photo = path.join(folder, 'table.png');
  await takePicture(`<!doctype html><style>body{margin:0}div{position:relative;width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden;
background:radial-gradient(ellipse at 40% 30%,#fff3,#0003),
repeating-linear-gradient(91deg,#c9a57c 0 118px,#c19b71 118px 121px,#cdab84 121px 240px,#bd966b 240px 243px)}
i{position:absolute;width:128px;height:128px;filter:drop-shadow(3px 5px 4px #0007)}
b{display:block;width:100%;height:100%;background-blend-mode:hard-light}
</style><div>${parts.join('')}</div>`, WIDTH, photo);
  const light = path.join(folder, 'table.jpg');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', photo, '-q:v', '3', light]);
  return { photo: light, asked: { width: WIDTH, groups } };
}
