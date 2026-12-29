// What a plan is made of: the parts to sort, the cells that receive them, and what is told of the whole.
import type { Size } from '../containers/containers.ts';

/** A part to sort, all its colours together. */
export interface Piece {
  part: string;
  name: string;
  /** The part it is a variant of, or itself: a part and its printed versions are sorted together. */
  base: string;
  quantity: number;
  /** The room one of them takes, in litres. */
  litres: number;
  /** The box around one of them; null when it is not known. */
  size: Size | null;
}

/** Why something has no place: no cell is big enough, no room is left, or a rule wants it only where it does not fit. */
export type Reason = 'size' | 'room' | 'rule';

/** Parts that go together: a category, or a single part. */
export interface Item {
  label: string;
  category: string;
  litres: number;
  pieces: Piece[];
  /** Said of what has no place. */
  reason?: Reason;
}

/** A cell of a unit of a container, and what is in it. */
export interface Cell {
  container: string;
  /** From 1. */
  unit: number;
  /** From 1. */
  cell: number;
  /** How many cells it is made of, this one and those after it: more than 1 when their partitions are out, or are to take out. */
  span: number;
  /** What may be put in it, in litres, once the share to fill is counted. */
  capacity: number;
  inside: Size | null;
  used: number;
  items: Item[];
}

/** The unit where the figures are. `overflow`: the litres that did not fit in it and are elsewhere. */
export interface FigureBox {
  container: string;
  unit: number;
  needed: number;
  capacity: number;
  overflow: number;
}

/** What the smallest cells received when they are kept for the smallest parts. */
export interface SmallCells {
  container: string;
  cells: number;
  pieces: number;
  litres: number;
}

/** What a rule wanted in a place that could not take it all. */
export interface RuleOverflow {
  rule: string;
  pieces: number;
}

export interface ContainerSummary {
  container: string;
  cells: number;
  cellsUsed: number;
  capacity: number;
  used: number;
}

/** A part that is in several cells. `forced`: no cell could hold it whole; otherwise, none had the room left. */
export interface SplitPart {
  base: string;
  name: string;
  cells: number;
  forced: boolean;
}

export interface Plan {
  cells: Cell[];
  containers: ContainerSummary[];
  /** Litres to sort, and litres that the cells may take. */
  needed: number;
  capacity: number;
  unplaced: Item[];
  unplacedLitres: number;
  split: SplitPart[];
  overflows: RuleOverflow[];
  figures: FigureBox | null;
  small: SmallCells | null;
  /** For what has no room: how many units more, if only this container is bought. */
  toBuy: { container: string; count: number }[];
}
