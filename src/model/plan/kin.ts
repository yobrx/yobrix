// Where a part goes when its size is not known: no plan can tell whether it goes in, but a person looks for it with those like it. It goes
// with its variants, else where its rule sends it, else with most of its category, else with its family.
import { type Family, type FamilySettings, familyOf } from '../families/families.ts';
import { type Rule, isTarget, matches } from '../rules/rules.ts';
import { isAboutFigures } from './figures.ts';
import { fits } from './lots.ts';
import type { Cell, Item, Piece } from './types.ts';

interface Kin {
  category: string;
  base: string;
}
/** A cell, and what is told to be in it. */
interface Told {
  cell: Cell;
  parts: Kin[];
}

/** The cell that has the most parts of this kind, among those that will do; null when none of them will. */
function fullest<T extends Told>(all: T[], isRight: (cell: Cell) => boolean, isSame: (category: string) => boolean): T | null {
  let [best, most]: [T | null, number] = [null, -1];
  for (const one of all) {
    if (!isRight(one.cell)) continue;
    const count = one.parts.filter(({ category }) => isSame(category)).length;
    if (count > most) [best, most] = [one, count];
  }
  return best;
}

/** Where the first rule about this part sends it. */
function byRule<T extends Told>(all: T[], rules: Rule[], category: string, piece: Piece): T | null {
  for (const rule of rules) {
    if (!rule.on) continue;
    let found: T | null = null;
    if (rule.kind === 'place' && matches(rule.match, category, [piece]))
      found = fullest(all, (cell) => isTarget(rule.target, cell), (one) => one === category);
    else if (rule.kind === 'figures' && isAboutFigures(category))
      found = fullest(all, ({ container }) => !rule.container || container === rule.container, isAboutFigures);
    if (found) return found;
  }
  return null;
}

/** With most of those that are alike, when there is any. */
function byLikeness<T extends Told>(all: T[], isSame: (category: string) => boolean): T | null {
  const found = fullest(all, () => true, isSame);
  return found?.parts.some(({ category }) => isSame(category)) ? found : null;
}

export interface Ways {
  rules: Rule[];
  families?: Pick<FamilySettings, 'moved'>;
}

/** Null when there is nothing like it anywhere. */
export function kinOf<T extends Told>(all: T[], { rules, families }: Ways, category: string, piece: Piece): T | null {
  const family = (one: string): Family => familyOf(one, null, families?.moved);
  return all.find(({ parts }) => parts.some(({ base }) => base === piece.base))
    ?? byRule(all, rules, category, piece)
    ?? byLikeness(all, (one) => one === category)
    ?? byLikeness(all, (one) => family(one) === family(category));
}

/** Nothing is known of the room it takes. */
export const isUnsized = ({ size, litres }: Pick<Piece, 'size' | 'litres'>): boolean => !size && !litres;

/** Takes apart what has a size and what has none. */
export function bySize(items: Item[]): { sized: Item[]; unsized: Item[] } {
  const only = (isRight: (piece: Piece) => boolean) =>
    items.map((item) => ({ ...item, pieces: item.pieces.filter(isRight) })).filter(({ pieces }) => pieces.length);
  return { sized: only((piece) => !isUnsized(piece)), unsized: only(isUnsized) };
}

const toldIn = (cells: Cell[]) => cells.map((cell) => ({
  cell, parts: cell.items.flatMap(({ category, pieces }) => pieces.map(({ base }) => ({ category, base }))),
}));

/** Where a part would go that the plan does not know: with those like it, in a cell that can hold it. */
export function likelyCell(cells: Cell[], ways: Ways, category: string, piece: Piece): Cell | null {
  return kinOf(toldIn(cells.filter(({ inside }) => fits(piece, inside))), ways, category, piece)?.cell ?? null;
}

/** Adds to the cells the parts without a size. They take no room there, for none is known, and move nothing. */
export function putUnsized(cells: Cell[], items: Item[], ways: Ways): void {
  const told = toldIn(cells);
  const found = items.flatMap((item) => item.pieces.map((piece) => ({ item, piece, to: kinOf(told, ways, item.category, piece) })));
  // Only once all have their place: the first ones would draw the others.
  for (const { item: { label, category }, piece, to } of found) {
    if (!to) continue;
    const same = to.cell.items.find((one) => one.label === label);
    if (same) same.pieces.push(piece);
    else to.cell.items.push({ label, category, litres: 0, pieces: [piece] });
  }
}
