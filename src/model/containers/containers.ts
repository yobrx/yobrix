// The containers of a person: boxes, cases with cells, bags. A container is a kind of box, of which there are `count` units, all alike.

/** Millimetres, in any order: only the three values sorted count. */
export interface Size {
  length: number;
  width: number;
  height: number;
}

export interface Container {
  id: string;
  name: string;
  /** How many units of it there are. */
  count: number;
  /** How many cells a unit has: 1 for a plain box. */
  cells: number;
  /** What a cell holds when it is filled to the brim, in litres. */
  litres: number;
  /** The inside of a cell; null when nothing limits it, as in a bag. */
  inside: Size | null;
  /** Put aside: it stays in the list and holds nothing. */
  aside?: boolean;
  /** The units put aside, by number. The others keep theirs. */
  unitsAside?: number[];
  /** The cells put aside, as `unit.cell`. */
  cellsAside?: string[];
  /** The names given to the units, by number. */
  unitNames?: Record<string, string>;
  /** The names given to the cells, as `unit.cell`. */
  cellNames?: Record<string, string>;
}

export const cellKey = (unit: number, cell: number): string => `${unit}.${cell}`;

/** Whether something may be put in this cell. */
export const isUsed = (container: Container, unit: number, cell: number): boolean =>
  !container.aside && !container.unitsAside?.includes(unit) && !container.cellsAside?.includes(cellKey(unit, cell));
