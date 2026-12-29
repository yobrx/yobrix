// The smallest cells for the smallest parts, whatever their category: a tiny part is lost at the bottom of a large box.
import { compareNames } from '../order.ts';
import { EPSILON, holds, litresOf } from './lots.ts';
import { LOOKAHEAD } from './spread.ts';
import type { Cell, Item, Piece } from './types.ts';

/** The cells of the smallest capacity; none when they are all alike. */
export function smallestCells(cells: Cell[]): Cell[] {
  const smallest = Math.min(...cells.map(({ capacity }) => capacity));
  const found = cells.filter(({ capacity }) => capacity <= smallest + EPSILON);
  return found.length < cells.length ? found : [];
}

interface Family {
  base: string;
  pieces: Piece[];
  /** The litres of the smallest of its pieces. */
  one: number;
  litres: number;
}

function familiesOf(items: Item[]): Family[] {
  const families = new Map<string, Family>();
  for (const piece of items.flatMap(({ pieces }) => pieces)) {
    const family = families.get(piece.base) ?? { base: piece.base, pieces: [], one: Infinity, litres: 0 };
    family.pieces.push(piece);
    family.one = Math.min(family.one, piece.litres);
    family.litres += piece.litres * piece.quantity;
    families.set(piece.base, family);
  }
  return [...families.values()];
}

/** The parts to take, from the smallest one, until `room` litres are full. A part is taken with its variants or not at all. */
function smallestPieces(items: Item[], smallest: Cell[], capacity: number): Set<Piece> {
  const needed = items.reduce((sum, { litres }) => sum + litres, 0);
  let room = smallest.reduce((sum, cell) => sum + cell.capacity, 0) * (capacity > 0 ? Math.min(1, needed / capacity) : 0);
  const families = familiesOf(items)
    .filter(({ one, pieces }) => one > 0 && smallest.some((cell) => holds(pieces, cell)))
    .sort((a, b) => a.one - b.one || compareNames(a.base, b.base));
  const taken = new Set<Piece>();
  let passed = 0;
  for (const { pieces, litres } of families) {
    if (litres > room + EPSILON) {
      if (++passed > LOOKAHEAD) break;
      continue;
    }
    for (const piece of pieces) taken.add(piece);
    room -= litres;
  }
  return taken;
}

/** Sets apart what goes in the smallest cells. `cells`: all those that are free. Both parts keep their categories. */
export function takeSmallest(items: Item[], smallest: Cell[], cells: Cell[]): { taken: Item[]; rest: Item[] } {
  const chosen = smallestPieces(items, smallest, cells.reduce((sum, { capacity }) => sum + capacity, 0));
  const taken: Item[] = [];
  const rest: Item[] = [];
  for (const item of items) {
    const pieces = item.pieces.filter((piece) => chosen.has(piece));
    if (!pieces.length) {
      rest.push(item);
      continue;
    }
    const others = item.pieces.filter((piece) => !chosen.has(piece));
    const litres = litresOf(pieces);
    taken.push({ ...item, litres, pieces });
    if (others.length) rest.push({ ...item, litres: Math.max(0, item.litres - litres), pieces: others });
  }
  return { taken, rest };
}
