// Where the parts are, once the plan is made.
import type { Cell, Plan } from './types.ts';

/** The cells as one walks along them: container by container, then unit by unit. */
export function cellsInOrder({ cells, containers }: Pick<Plan, 'cells' | 'containers'>): Cell[] {
  const order = new Map(containers.map(({ container }, i) => [container, i]));
  const rank = ({ container }: Cell): number => order.get(container) ?? order.size;
  return [...cells].sort((a, b) => rank(a) - rank(b) || a.unit - b.unit || a.cell - b.cell);
}

/** The cells of each part, by its number, in their order. A part has one, unless none could hold it whole or none had the room left. */
export function placesOf(plan: Plan): Map<string, Cell[]> {
  const places = new Map<string, Cell[]>();
  for (const cell of cellsInOrder(plan))
    for (const part of new Set(cell.items.flatMap(({ pieces }) => pieces.map((piece) => piece.part))))
      places.set(part, [...places.get(part) ?? [], cell]);
  return places;
}
