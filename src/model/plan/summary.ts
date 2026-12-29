// What is told of a plan once everything has its place: how full it is, what is cut, what is missing and what to buy.
import type { Container } from '../containers/containers.ts';
import { EPSILON, fits, holds } from './lots.ts';
import type { Cell, ContainerSummary, Item, Piece, Plan, SplitPart } from './types.ts';

const litresIn = (items: Item[]): number => items.reduce((sum, { litres }) => sum + litres, 0);

function summaryOf({ id }: Container, cells: Cell[]): ContainerSummary {
  const own = cells.filter(({ container }) => container === id);
  return {
    container: id,
    cells: own.length,
    cellsUsed: own.filter(({ items }) => items.length).length,
    capacity: own.reduce((sum, { capacity }) => sum + capacity, 0),
    used: own.reduce((sum, { used }) => sum + used, 0),
  };
}

function splitParts(cells: Cell[]): SplitPart[] {
  const parts = new Map<string, { pieces: Piece[]; cells: Set<Cell> }>();
  for (const cell of cells)
    for (const piece of cell.items.flatMap(({ pieces }) => pieces)) {
      const part = parts.get(piece.base) ?? { pieces: [], cells: new Set() };
      part.pieces.push(piece);
      part.cells.add(cell);
      parts.set(piece.base, part);
    }
  return [...parts].filter(([, part]) => part.cells.size > 1).map(([base, part]) =>
    ({ base, name: part.pieces[0].name, cells: part.cells.size, forced: !cells.some((cell) => holds(part.pieces, cell)) }));
}

/** What a rule keeps out of the other cells is not mended by buying one. */
function toBuy(unplaced: Item[], containers: Container[], fill: number): Plan['toBuy'] {
  const missing = unplaced.filter(({ reason }) => reason !== 'rule');
  const litres = litresIn(missing);
  if (litres <= EPSILON) return [];
  const pieces = missing.flatMap((item) => item.pieces);
  return containers.filter((one) => one.litres > 0 && pieces.every((piece) => fits(piece, one.inside)))
    .map((one) => ({ container: one.id, count: Math.ceil(litres / (one.litres * one.cells * fill)) }));
}

type Told = Pick<Plan, 'cells' | 'unplaced' | 'overflows' | 'figures' | 'small'> & { items: Item[]; containers: Container[]; fill: number };

export function summed({ items, containers, fill, ...plan }: Told): Plan {
  const summaries = containers.map((one) => summaryOf(one, plan.cells));
  return {
    ...plan,
    containers: summaries,
    needed: litresIn(items),
    capacity: summaries.reduce((sum, { capacity }) => sum + capacity, 0),
    unplacedLitres: litresIn(plan.unplaced),
    split: splitParts(plan.cells),
    toBuy: toBuy(plan.unplaced, containers, fill),
  };
}
