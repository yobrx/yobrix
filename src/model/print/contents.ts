// What is told of each cell on paper: what the plan puts there, and what it leaves aside but that has its place all the same: the parts
// of the sets that stay built, for the day they are taken apart.
import type { PartTotal } from '../parts/parts.ts';
import { isSticker, pieceOf } from '../plan/items.ts';
import { type Ways, kinOf } from '../plan/kin.ts';
import type { Cell, Plan } from '../plan/types.ts';

export interface Placed {
  part: string;
  name: string;
  category: string;
  base: string;
  /** How many are to sort now, and how many there will be once every set is taken apart. */
  now: number;
  all: number;
}

export interface Filled {
  cell: Cell;
  parts: Placed[];
}

export interface Contents {
  /** Every cell, in the order of the plan it comes from. */
  filled: Filled[];
  /** The parts that nothing says where to put. */
  apart: Placed[];
}

function filledOf({ cells }: Plan, categories: Map<string, string>): Filled[] {
  return cells.map((cell) => {
    const parts = new Map<string, Placed>();
    for (const { category, pieces } of cell.items)
      for (const { part, name, base, quantity } of pieces) {
        const known = parts.get(part);
        if (known) {
          known.now += quantity;
          known.all += quantity;
        } else parts.set(part, { part, name, base, category: categories.get(part) ?? category, now: quantity, all: quantity });
      }
    return { cell, parts: [...parts.values()] };
  });
}

/** `now`: the parts to sort. `all`: those there would be if no set stayed built. */
export function contentsOf(plan: Plan, ways: Ways, now: PartTotal[], all: PartTotal[]): Contents {
  const filled = filledOf(plan, new Map(all.map(({ number, category }) => [number, category])));
  const byPart = new Map<string, Filled>();
  const placed = new Map<string, number>();
  for (const one of filled)
    for (const { part, now: count } of one.parts) {
      placed.set(part, (placed.get(part) ?? 0) + count);
      if (!byPart.has(part)) byPart.set(part, one);
    }
  // What found no room gets none here: the label would say that it is in a box that is full.
  const refused = new Set(plan.unplaced.flatMap(({ pieces }) => pieces.map(({ part }) => part)));
  const toSort = new Map(now.map(({ number, quantity }) => [number, quantity]));
  const added = all.flatMap((part): { to: Filled | null; one: Placed }[] => {
    const known = placed.get(part.number) ?? 0;
    if (part.quantity <= known || isSticker(part)) return [];
    const to = byPart.get(part.number) ?? (refused.has(part.number) ? null : kinOf(filled, ways, part.category, pieceOf(part)));
    const { number, name, category, base, quantity } = part;
    const missing = Math.max(0, (toSort.get(number) ?? 0) - known);
    return [{ to, one: { part: number, name, category, base, now: missing, all: quantity - known } }];
  });
  // Only once all have their place: the first ones would draw the others.
  for (const { to, one } of added) {
    const same = to?.parts.find(({ part }) => part === one.part);
    if (same) {
      same.now += one.now;
      same.all += one.all;
    } else to?.parts.push(one);
  }
  return { filled, apart: added.filter(({ to }) => !to).map(({ one }) => one) };
}
