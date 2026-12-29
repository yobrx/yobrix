// How a person calls a unit and a cell.
import type { Cell } from '../plan/types.ts';
import { type Container, cellKey } from './containers.ts';

/** The name of a unit: the one it was given, else that of its container and its number. */
export function unitName({ name, count, unitNames }: Container, unit: number): string {
  return unitNames?.[unit] || (count > 1 ? `${name} ${unit}` : name);
}

/** The name of a cell within its unit: the one it was given, else its number. Empty when the unit is a plain box. */
function cellName({ cells, cellNames }: Container, unit: number, cell: number): string {
  return cellNames?.[cellKey(unit, cell)] || (cells > 1 ? String(cell) : '');
}

/** The name of a cell of the plan. Several that are one have the name of the first, when it alone was given one, else all of theirs: "3 + 4". */
export function nameOfCell(container: Container, { unit, cell, span }: Pick<Cell, 'unit' | 'cell' | 'span'>): string {
  const all = Array.from({ length: span }, (_, i) => cell + i);
  const given = all.filter((one) => container.cellNames?.[cellKey(unit, one)]);
  return given.length === 1 && given[0] === cell ? cellName(container, unit, cell) : all.map((one) => cellName(container, unit, one)).join(' + ');
}
