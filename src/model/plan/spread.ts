// Spreads the parts over the cells: all of them serve, filled to the same share. The largest items go to the largest cells, and an item
// stays together in cells that follow each other.
//
// Two rules never bend: a piece only goes where it fits, and a part with its variants is in one cell unless none can hold it. The last lot
// of a cell may then go past the share that was aimed at, never past what the cell holds.
import { EPSILON, type Lot, freeIn, hasLeft, holds, litresLeft, lotFits, lotsOf, putAll, putUpTo } from './lots.ts';
import type { Cell, Item } from './types.ts';

/** The lots passed over in a cell, being too large for what is left of it, before the next cell is tried. */
export const LOOKAHEAD = 30;

interface Work {
  lots: Lot[];
  /** The cells to fill, the largest first. */
  cells: Cell[];
  universe: Cell[];
}

export interface SpreadOptions {
  /** Every cell of the plan, to know whether a lot could be whole somewhere. */
  universe?: Cell[];
  /** A lot that would be whole in a cell out of these is left for later rather than cut. */
  keepWhole?: boolean;
}

const has = (cell: Cell, lot: Lot): number => Number(cell.items.some(({ label }) => label === lot.label));

/** Where a lot fits: with its own first, then where there is the most room. */
const placesFor = ({ cells }: Work, lot: Lot, except?: Cell): Cell[] =>
  cells.filter((cell) => cell !== except && lotFits(lot, cell.inside))
    .sort((a, b) => has(b, lot) - has(a, lot) || freeIn(b) - freeIn(a));

const takesWhole = (cell: Cell, lot: Lot): boolean => litresLeft(lot) <= freeIn(cell) + EPSILON;

function putWhole(places: Cell[], lot: Lot): boolean {
  const cell = places.find((one) => takesWhole(one, lot));
  if (cell) putAll(cell, lot);
  return !!cell;
}

function putInSeveral(places: Cell[], lot: Lot): void {
  for (const cell of places) {
    if (!hasLeft(lot)) return;
    putUpTo(cell, lot, freeIn(cell));
  }
}

/** A lot that does not fit in the cell being filled goes elsewhere at once. A whole one that finds no room is seen again at the end. */
function divert(work: Work, lot: Lot, from: Cell): void {
  const places = placesFor(work, lot, from);
  if (lot.whole) putWhole(places, lot);
  else putInSeveral(places, lot);
}

function fill(work: Work, cell: Cell, limit: number): void {
  let passed = 0;
  for (const lot of work.lots) {
    if (!hasLeft(lot)) continue;
    if (!lotFits(lot, cell.inside)) {
      divert(work, lot, cell);
      continue;
    }
    const room = limit - cell.used;
    if (room <= EPSILON) return;
    const isPut = lot.whole ? putWhole([cell], lot) : putUpTo(cell, lot, room) > 0;
    if ((!isPut || hasLeft(lot)) && ++passed > LOOKAHEAD) return;
  }
}

/** Each cell takes its part of what is left. The share is counted again each time, so that what went elsewhere leaves no cell empty. */
function fillEach(work: Work): void {
  work.cells.forEach((cell, i) => {
    const litres = work.lots.reduce((sum, lot) => sum + litresLeft(lot), 0);
    const room = work.cells.slice(i).reduce((sum, one) => sum + Math.max(0, freeIn(one)), 0);
    const share = room > 0 ? Math.min(1, litres / room) : 0;
    fill(work, cell, cell.used + Math.max(0, freeIn(cell)) * share);
  });
}

/** What is left goes where there is room: whole if it can be, in several cells as a last resort. */
function placeRest(work: Work, keepWhole: boolean): void {
  for (const lot of work.lots) {
    if (!hasLeft(lot)) continue;
    const places = placesFor(work, lot);
    if (lot.whole) {
      if (putWhole(places, lot)) continue;
      const pieces = lot.members.map(({ piece }) => piece);
      if (keepWhole && work.universe.some((cell) => !work.cells.includes(cell) && holds(pieces, cell))) continue;
    }
    putInSeveral(places, lot);
  }
}

/** What has no place, item by item, and whether it is the size or the room that is missing. */
function leftOver({ lots, universe }: Work): Item[] {
  const items = new Map<string, Item>();
  for (const lot of lots.filter(hasLeft)) {
    const item = items.get(lot.label) ?? { label: lot.label, category: lot.category, litres: 0, pieces: [] };
    for (const { piece, left } of lot.members) {
      if (left === 0) continue;
      item.litres += piece.litres * left;
      item.pieces.push({ ...piece, quantity: left });
    }
    if (!universe.some((cell) => lotFits(lot, cell.inside))) item.reason = 'size';
    else item.reason ??= 'room';
    items.set(lot.label, item);
  }
  return [...items.values()];
}

/** Puts the items in the cells, which it fills, and gives what has no place. */
export function spread(items: Item[], cells: Cell[], { universe = cells, keepWhole = false }: SpreadOptions = {}): Item[] {
  const work: Work = { lots: lotsOf(items, universe), cells: [...cells].sort((a, b) => b.capacity - a.capacity), universe };
  fillEach(work);
  placeRest(work, keepWhole);
  return leftOver(work);
}
