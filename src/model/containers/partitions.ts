// The partitions between the cells of a unit: those that come out, those that do not, and the cells that are one once they are out.
import { type Container, type Size, cellKey, isUsed } from './containers.ts';

const isWall = ({ walls }: Container, cell: number): boolean => !!walls?.includes(cell);

/** Whether a pair starts here: cells are counted by two from the last wall. */
function startsPair(container: Container, cell: number): boolean {
  const last = Math.max(0, ...(container.walls ?? []).filter((wall) => wall < cell));
  return !isWall(container, cell) && (cell - last) % 2 === 1;
}

/** Whether the next cell would stay alone between a pair that is already one, and ends here, and a wall. */
const endsTrio = (container: Container, unit: number, cell: number): boolean =>
  cell > 1 && !isWall(container, cell) && (cell + 1 === container.cells || isWall(container, cell + 1))
  && isJoined(container, unit, cell - 1);

/** Whether the partition between this cell and the next one comes out. */
export const canJoin = (container: Container, unit: number, cell: number): boolean =>
  !!container.removable && cell < container.cells && isUsed(container, unit, cell) && isUsed(container, unit, cell + 1)
  && (startsPair(container, cell) || endsTrio(container, unit, cell));

/** Whether it is out already. */
export function isJoined(container: Container, unit: number, cell: number): boolean {
  return !!container.joined?.includes(cellKey(unit, cell)) && canJoin(container, unit, cell);
}

/** How many cells are one from this one on: 1, 2 or 3. */
export function spanOf(container: Container, unit: number, cell: number): number {
  let span = 1;
  while (isJoined(container, unit, cell + span - 1)) span++;
  return span;
}

/** The inside of cells that are one: as many times the length. */
export const joinedInside = (inside: Size | null, span: number): Size | null => inside && { ...inside, length: inside.length * span };
