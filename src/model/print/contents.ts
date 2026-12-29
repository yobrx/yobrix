// What is told of each cell on paper: what the plan puts there, and what it leaves aside but that has its place all the same: the parts
// without a known size, and those of the sets that stay built, for the day they are taken apart.
import type { PartTotal } from '../parts/parts.ts';
import { isAboutFigures } from '../plan/figures.ts';
import type { Cell, Piece, Plan } from '../plan/types.ts';
import { type Rule, isTarget, matches } from '../rules/rules.ts';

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

/** A sheet of stickers is not sorted with the parts: nobody looks for its place. */
const STICKERS = 'Stickers';

/** The cell that has the most parts of this kind, among those that will do; null when none of them will. */
function fullest(filled: Filled[], isRight: (cell: Cell) => boolean, isSame: (category: string) => boolean): Filled | null {
  let [best, most]: [Filled | null, number] = [null, -1];
  for (const one of filled) {
    if (!isRight(one.cell)) continue;
    const count = one.parts.filter(({ category }) => isSame(category)).length;
    if (count > most) [best, most] = [one, count];
  }
  return best;
}

/** Where the first rule about this part sends it. */
function byRule(filled: Filled[], rules: Rule[], part: PartTotal): Filled | null {
  const piece: Piece = { part: part.number, name: part.name, base: part.base, quantity: part.quantity, litres: 0, size: part.size };
  for (const rule of rules) {
    if (!rule.on) continue;
    let found: Filled | null = null;
    if (rule.kind === 'place' && matches(rule.match, part.category, [piece]))
      found = fullest(filled, (cell) => isTarget(rule.target, cell), (category) => category === part.category);
    else if (rule.kind === 'figures' && isAboutFigures(part.category))
      found = fullest(filled, ({ container }) => !rule.container || container === rule.container, isAboutFigures);
    if (found) return found;
  }
  return null;
}

/** With most of its category, when there is any of it. */
function byCategory(filled: Filled[], { category }: PartTotal): Filled | null {
  const found = fullest(filled, () => true, (one) => one === category);
  return found?.parts.some((one) => one.category === category) ? found : null;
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
export function contentsOf(plan: Plan, rules: Rule[], now: PartTotal[], all: PartTotal[]): Contents {
  const filled = filledOf(plan, new Map(all.map(({ number, category }) => [number, category])));
  const [byPart, byBase] = [new Map<string, Filled>(), new Map<string, Filled>()];
  const placed = new Map<string, number>();
  for (const one of filled)
    for (const { part, base, now: count } of one.parts) {
      placed.set(part, (placed.get(part) ?? 0) + count);
      if (!byPart.has(part)) byPart.set(part, one);
      if (!byBase.has(base)) byBase.set(base, one);
    }
  // What found no room gets none here: the label would say that it is in a box that is full.
  const refused = new Set(plan.unplaced.flatMap(({ pieces }) => pieces.map(({ part }) => part)));
  const toSort = new Map(now.map(({ number, quantity }) => [number, quantity]));
  const added = all.flatMap((part): { to: Filled | null; one: Placed }[] => {
    const known = placed.get(part.number) ?? 0;
    if (part.quantity <= known || part.category === STICKERS) return [];
    const to = byPart.get(part.number)
      ?? (refused.has(part.number) ? null : byBase.get(part.base) ?? byRule(filled, rules, part) ?? byCategory(filled, part));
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
