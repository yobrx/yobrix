// The containers of a person: boxes, cases with cells, bags. A container is a kind of box, of which there are `count` units, all alike.
import type { Mark } from './marks.ts';

/** Millimetres, in any order: only the three values sorted count. */
export interface Size {
  length: number;
  width: number;
  height: number;
}

/** A unit of a container. */
export interface UnitPlace {
  container: string;
  unit: number;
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
  /** The names given after what is inside, without their codes, by unit and by `unit.cell`: one that a person changed is theirs. */
  autoNames?: Record<string, string>;
  /** What is written large on a label, when it is not the name: "A", or "B3" for a cell. */
  unitCodes?: Record<string, string>;
  cellCodes?: Record<string, string>;
  /** The partitions between the cells come out, so that two of them, or three, make one. */
  removable?: boolean;
  /** The cells that a wall follows, which never comes out. */
  walls?: number[];
  /** The cells whose partition with the next one is out, as `unit.cell`. */
  joined?: string[];
  /** The units that are packed in another box, by number. */
  packedIn?: Record<string, UnitPlace>;
  /** A unit from outside: what a label covers. Its height is only needed for the sides. */
  top?: Pick<Size, 'length' | 'width'> & Partial<Pick<Size, 'height'>>;
  /** By number of unit. */
  marks?: Record<string, Mark>;
  /** Where the cells are, seen from above: see `spotsIn`. */
  layout?: string;
}

export const cellKey = (unit: number, cell: number): string => `${unit}.${cell}`;

/** Whether something may be put in this cell. */
export const isUsed = (container: Container, unit: number, cell: number): boolean =>
  !container.aside && !container.unitsAside?.includes(unit) && !container.cellsAside?.includes(cellKey(unit, cell));
