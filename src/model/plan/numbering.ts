// The numbers of the units and of the cells, in an order one can read. The units of a container are all alike: the first one starts with
// the categories in A, the last one ends with those in Z, and so do the cells of a unit. The empty ones come last.
import { compareNames } from '../order.ts';
import type { Cell, FigureBox } from './types.ts';

interface Ranked<T> {
  what: T;
  /** The first of its categories; none when it is empty. */
  first: string | undefined;
  used: number;
  number: number;
}

const firstOf = (cells: Cell[]): string | undefined =>
  cells.flatMap(({ items }) => items.map(({ category }) => category)).sort(compareNames)[0];

function compare(a: Ranked<unknown>, b: Ranked<unknown>): number {
  if (a.first === undefined && b.first === undefined) return a.number - b.number;
  if (a.first === undefined) return 1;
  if (b.first === undefined) return -1;
  return compareNames(a.first, b.first) || b.used - a.used || a.number - b.number;
}

const upwards = (numbers: number[]): number[] => numbers.sort((a, b) => a - b);

function renumberCells(cells: Cell[]): void {
  const numbers = upwards(cells.map(({ cell }) => cell));
  cells.map((what) => ({ what, first: firstOf([what]), used: what.used, number: what.cell })).sort(compare)
    .forEach(({ what }, i) => { what.cell = numbers[i]; });
}

/** Renumbers the cells of these containers, in place. `figures` follows its unit. */
export function renumber(cells: Cell[], containers: string[], figures: FigureBox | null): void {
  for (const container of containers) {
    const units = Map.groupBy(cells.filter((cell) => cell.container === container), ({ unit }) => unit);
    const numbers = upwards([...units.keys()]);
    // Units that do not have the same cells free cannot be taken one for the other: they keep their numbers.
    const alike = new Set([...units.values()].map((unit) => upwards(unit.map(({ cell }) => cell)).join())).size <= 1;
    const ranked = [...units].map(([number, what]) =>
      ({ what, first: firstOf(what), used: what.reduce((sum, { used }) => sum + used, 0), number })).sort(compare);
    const given = new Map(ranked.map(({ number }, i) => [number, alike ? numbers[i] : number]));
    for (const { what, number } of ranked) {
      renumberCells(what);
      for (const cell of what) cell.unit = given.get(number) ?? number;
    }
    if (figures?.container === container) figures.unit = given.get(figures.unit) ?? figures.unit;
  }
}
