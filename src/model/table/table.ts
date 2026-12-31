// The parts laid on a table, on a photo of it: where each one is, which one it is, and those that are already put away.
import { Reader } from '../project/reader.ts';

/** A circle on the photo, in its dots. */
export interface Spot {
  id: number;
  x: number;
  y: number;
  /** How far around the point the part goes. */
  reach: number;
  /** Several for a pile; none when nobody knows it. */
  parts: string[];
  isSure: boolean;
}
export interface PhotoSize { width: number; height: number }
export interface Table extends PhotoSize {
  spots: Spot[];
  /** What is put away: see `awayKey`. */
  away: string[];
  /** What waits for its box, because one is not sure: it is still on the table. The same keys. */
  aside?: string[];
}

/** The part of the width that is circled when nothing was said. */
const REACH = 1 / 25;
const [LEAST, MOST] = [1 / 100, 1 / 4];

export const emptyTable = ({ width, height }: PhotoSize): Table => ({ width, height, spots: [], away: [] });
/** A part of a pile is put away apart from the others. */
export const awayKey = (spot: Pick<Spot, 'id'>, part: string): string => `${spot.id} ${part}`;

/** The groups that an assistant wrote, in the dots of the photo as it is shown. Their `width` is that of the photo as it saw it. */
export function readTable(given: unknown, photo: PhotoSize): Table {
  const file = new Reader(given, '');
  const scale = photo.width / (file.has('width') ? file.number('width', 1, Infinity) : photo.width);
  const spots = file.list('groups').flatMap((group) => {
    const parts = group.texts('parts');
    const isSure = parts.length > 0 && (!group.has('isSure') || group.truth('isSure'));
    return group.points('at').map(([x, y, reach]) => ({ x: x * scale, y: y * scale, reach: reach ? reach * scale : photo.width * REACH, parts, isSure }));
  });
  return { ...emptyTable(photo), spots: spots.map((spot, i) => ({ id: i + 1, ...spot })) };
}

/** The new one comes last. */
export function withSpot(table: Table, x: number, y: number): Table {
  const id = Math.max(0, ...table.spots.map((spot) => spot.id)) + 1;
  return { ...table, spots: [...table.spots, { id, x, y, reach: table.width * REACH, parts: [], isSure: false }] };
}

export function withoutSpot(table: Table, id: number): Table {
  const start = awayKey({ id }, '');
  const others = (keys: string[]) => keys.filter((key) => !key.startsWith(start));
  return { ...table, spots: table.spots.filter((spot) => spot.id !== id), away: others(table.away), aside: others(asideOf(table)) };
}

const withChange = (table: Table, id: number, change: (spot: Spot) => Partial<Spot>): Table =>
  ({ ...table, spots: table.spots.map((spot) => (spot.id === id ? { ...spot, ...change(spot) } : spot)) });

/** A person says which part it is: it is sure, and there is no pile any more. */
export const named = (table: Table, id: number, part: string): Table => withChange(table, id, () => ({ parts: [part], isSure: true }));

export const resized = (table: Table, id: number, times: number): Table =>
  withChange(table, id, ({ reach }) => ({ reach: Math.min(table.width * MOST, Math.max(table.width * LEAST, reach * times)) }));

/** The circle that is pressed: the one whose middle is the nearest. `least`: what a finger covers. */
export function spotAt({ spots }: Table, x: number, y: number, least: number): Spot | null {
  const near = spots.map((spot) => ({ spot, far: Math.hypot(spot.x - x, spot.y - y) }))
    .filter(({ spot, far }) => far <= Math.max(spot.reach, least));
  return near.toSorted((one, other) => one.far - other.far)[0]?.spot ?? null;
}

const asideOf = ({ aside = [] }: Table): string[] => aside;
const without = (keys: string[], others: string[]): string[] => keys.filter((key) => !others.includes(key));

export const putAwayFrom = (table: Table, keys: string[]): Table =>
  ({ ...table, away: [...new Set([...table.away, ...keys])], aside: without(asideOf(table), keys) });
export const takenBack = (table: Table, keys: string[]): Table =>
  ({ ...table, away: without(table.away, keys), aside: without(asideOf(table), keys) });
export const setAside = (table: Table, keys: string[]): Table =>
  ({ ...table, away: without(table.away, keys), aside: [...new Set([...asideOf(table), ...keys])] });
