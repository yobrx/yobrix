// The figures in one box: their heads, bodies, hair and tools, away from the bricks.
import { EPSILON, fits } from './lots.ts';
import type { Cell, Item } from './types.ts';

/** The room a box should have beyond what is needed; the smallest box that just holds them comes next. */
const MARGIN = 1.3;

/** The categories of the catalogue that are about figures: "Minifig Heads", "Minidoll Legs"... */
export const isAboutFigures = (category: string): boolean => /^(minifig|minidoll)/i.test(category);

const capacityOf = (unit: Cell[]): number => unit.reduce((sum, { capacity }) => sum + capacity, 0);

/**
 * The unit to keep for them, with all its cells: of the container that is asked for, if there is one, else the smallest that holds
 * everything with some room to spare, then without, then the largest. Empty when there is no cell at all.
 */
export function boxForFigures(cells: Cell[], figures: Item[], container: string | null): Cell[] {
  const units = [...Map.groupBy(cells, (cell) => `${cell.container}#${cell.unit}`).values()];
  const wanted = units.filter(([first]) => first.container === container);
  const choice = wanted.length ? wanted : units;
  const needed = figures.reduce((sum, { litres }) => sum + litres, 0);
  const pieces = figures.flatMap((item) => item.pieces);
  const takesAll = (unit: Cell[]) => pieces.every((piece) => unit.some(({ inside }) => fits(piece, inside)));
  const smallest = (margin: number) => choice.filter((unit) => capacityOf(unit) + EPSILON >= needed * margin && takesAll(unit))
    .sort((a, b) => capacityOf(a) - capacityOf(b))[0];
  return smallest(MARGIN) ?? smallest(1) ?? [...choice].sort((a, b) => capacityOf(b) - capacityOf(a))[0] ?? [];
}
