// The plan that one follows. As soon as a box is put away, or something is moved by hand, every part keeps the cell it is in: a new set, or
// a new rule, then only touches what has no cell yet.
import { type Container, type UnitPlace, isUsed } from '../containers/containers.ts';
import { freeIn, hasLeft, leftOver, lotFits, lotsOf, putPart, putUpTo } from './lots.ts';
import type { Cell, Item, Plan } from './types.ts';

export interface CellPlace extends UnitPlace {
  cell: number;
}

/** What a cell keeps. */
export interface HeldCell extends CellPlace {
  span: number;
  /** How many of each part, by number. */
  parts: Record<string, number>;
  /** The parts are in the box for good, and not only on paper. */
  isDone?: boolean;
}

/** Where a cell is, without what is in it. */
export const placeOf = ({ container, unit, cell }: CellPlace): CellPlace => ({ container, unit, cell });
export const placeKey = ({ container, unit, cell }: CellPlace): string => `${container}#${unit}.${cell}`;

/** Every cell with something in it, as the plan has it. `held`: those that were already kept, for what is done. */
export function heldOf({ cells }: Pick<Plan, 'cells'>, held: HeldCell[] = []): HeldCell[] {
  const done = new Set(held.filter(({ isDone }) => isDone).map(placeKey));
  return cells.filter((cell) => cell.items.length || done.has(placeKey(cell))).map((cell) => {
    const { container, unit, cell: number, span, items } = cell;
    const parts: Record<string, number> = {};
    for (const { part, quantity } of items.flatMap(({ pieces }) => pieces)) parts[part] = (parts[part] ?? 0) + quantity;
    return { container, unit, cell: number, span, parts, ...(done.has(placeKey(cell)) && { isDone: true }) };
  });
}

/** How many cells are one, for those that are kept so and still exist. */
export function heldSpans(held: HeldCell[], containers: Container[]): Map<string, number> {
  const byId = new Map(containers.map((one) => [one.id, one]));
  return new Map(held.filter(({ container, unit, cell, span }) => {
    const own = byId.get(container);
    return own && unit <= own.count && cell + span - 1 <= own.cells
      && Array.from({ length: span }, (_, i) => cell + i).every((one) => isUsed(own, unit, one));
  }).map((one) => [placeKey(one), one.span]));
}

/** Puts in each cell what it keeps, as far as one still has it, and gives the rest. */
export function putHeld(items: Item[], cells: Cell[], held: HeldCell[]): Item[] {
  const lots = lotsOf(items, []);
  const byPlace = new Map(cells.map((cell) => [placeKey(cell), cell]));
  for (const one of held) {
    const cell = byPlace.get(placeKey(one));
    if (!cell) continue;
    for (const lot of lots)
      for (const member of lot.members) putPart(cell, lot, member, Math.min(one.parts[member.piece.part] ?? 0, member.left));
  }
  // More of a part that has a cell goes with it, as long as there is room.
  for (const lot of lots.filter(hasLeft))
    for (const cell of cells.filter((one) => one.items.some(({ pieces }) => pieces.some(({ base }) => base === lot.base))))
      if (lotFits(lot, cell.inside)) putUpTo(cell, lot, Math.max(0, freeIn(cell)));
  return leftOver(lots).map(({ reason: _, ...item }) => item);
}
