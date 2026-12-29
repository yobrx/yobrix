// The faces of a box where a label may go: those of the box, outside and under its lid, then the floor and the walls of each cell.
import type { Container, Size } from '../containers/containers.ts';
import { joinedInside } from '../containers/partitions.ts';

export const FACES = [
  'top', 'front', 'back', 'left', 'right', 'under', 'lid', 'floor', 'wallFront', 'wallBack', 'wallLeft', 'wallRight',
] as const;
export type Face = typeof FACES[number];

/** Millimetres. */
export interface Area {
  width: number;
  height: number;
}

const OF_CELLS: readonly Face[] = ['floor', 'wallFront', 'wallBack', 'wallLeft', 'wallRight'];
const SIDES: readonly Face[] = ['front', 'back', 'left', 'right'];
/** What a bag gets, whose size nobody knows: a sheet of A4, that can be folded. */
const SHEET: Area = { width: 297, height: 210 };

/** Whether each cell has its own, and not each box. */
export const isOfCells = (face: Face): boolean => OF_CELLS.includes(face);

/** What is not known of the box, and that this face needs: its outside, its height, or the inside of its cells. */
export function missingFor(face: Face, { top, inside }: Pick<Container, 'top' | 'inside'>): 'outside' | 'height' | 'inside' | null {
  if (face === 'floor') return null;
  if (isOfCells(face)) return inside ? null : 'inside';
  if (!top) return 'outside';
  return SIDES.includes(face) && !top.height ? 'height' : null;
}

/** With some play all around, for a label that slides inside. */
const loose = (width: number, height: number, play: number): Area =>
  ({ width: Math.max(1, width - 2 * play), height: Math.max(1, height - 2 * play) });

function floorOf(top: Container['top'], inside: Size | null): Area {
  if (inside) return { width: inside.length, height: inside.width };
  return top ? { width: top.length, height: top.width } : SHEET;
}

/** The size of the label of a face; null when it cannot be known. `span`: how many cells are one. */
export function areaOf(face: Face, container: Pick<Container, 'top' | 'inside'>, span: number, play: number): Area | null {
  if (missingFor(face, container)) return null;
  const { top } = container;
  const inside = joinedInside(container.inside, span);
  if (face === 'floor') return floorOf(top, inside);
  if (isOfCells(face)) {
    if (!inside) return null;
    return loose(face === 'wallFront' || face === 'wallBack' ? inside.length : inside.width, inside.height, play);
  }
  if (!top) return null;
  const { length, width, height = 0 } = top;
  if (face === 'front' || face === 'back') return { width: length, height };
  if (face === 'left' || face === 'right') return { width, height };
  return face === 'lid' ? loose(length, width, play) : { width: length, height: width };
}
