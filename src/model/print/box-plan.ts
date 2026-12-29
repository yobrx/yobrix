// The plan of a box with cells: each one at its place, as one sees them once the lid is open.
import type { Container } from '../containers/containers.ts';
import { spotsIn } from '../containers/layout.ts';
import type { Filled } from './contents.ts';

export interface PlanSpot {
  filled: Filled;
  /** From 1. */
  row: number;
  column: number;
  span: number;
}

export interface BoxPlan {
  spots: PlanSpot[];
  rows: number;
  columns: number;
}

/** `cells`: those of one unit. Null when nobody said where they are: a plan is not guessed. */
export function boxPlanOf({ layout, cells: count }: Container, cells: Filled[]): BoxPlan | null {
  const places = layout ? spotsIn(layout, count) : null;
  if (!places || cells.length < 2) return null;
  return {
    spots: cells.map((filled) => ({ filled, ...places[filled.cell.cell - 1], span: filled.cell.span })),
    rows: Math.max(...places.map(({ row }) => row)),
    columns: Math.max(...places.map(({ column }) => column)),
  };
}

/** Its two halves, cut as near the middle as can be without cutting cells that are one; null when it cannot be cut. */
export function halvesOf({ spots, rows, columns }: BoxPlan): [BoxPlan, BoxPlan] | null {
  const cut = Array.from({ length: columns - 1 }, (_, i) => i + 1)
    .sort((a, b) => Math.abs(2 * a - columns) - Math.abs(2 * b - columns))
    .find((after) => spots.every(({ column, span }) => column > after || column + span - 1 <= after));
  if (cut === undefined) return null;
  const right = spots.filter(({ column }) => column > cut).map((spot) => ({ ...spot, column: spot.column - cut }));
  return [
    { spots: spots.filter(({ column }) => column <= cut), rows, columns: cut },
    { spots: right, rows, columns: columns - cut },
  ];
}
