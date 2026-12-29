// The common parts: those one has many of, and that are small, each in a cell of its own. When the cells run out, the smallest parts come
// first.
import type { Container } from '../containers/containers.ts';
import { canJoin, isJoined, joinedInside } from '../containers/partitions.ts';
import { compareNumbers } from '../order.ts';
import { EPSILON, type Lot, litresLeft, lotFits, putUpTo } from '../plan/lots.ts';
import type { Cell } from '../plan/types.ts';
import type { FamilySettings } from './families.ts';
import { byShape, familyOfLot, largestIn } from './loads.ts';

/** Beyond four cells, a part has a box of its own. */
const MOST_CELLS = 4;
const CUBIC_CM = 1000;

export const isEmpty = (cell: Cell): boolean => !cell.items.length && cell.used <= 0;
export const roomIn = (cell: Cell): number => Math.max(0, cell.capacity - cell.used);

/** The cells of one container, whose partitions may come out as the plan is made. */
export class CommonCells {
  readonly container: Container;
  /** Every cell of the plan. A cell that is joined to the one before it leaves it. */
  readonly #cells: Cell[];
  readonly #open: Set<Cell>;

  constructor(container: Container, cells: Cell[], open: Set<Cell>) {
    this.container = container;
    this.#cells = cells;
    this.#open = open;
  }

  free(): Cell[] {
    return this.#cells.filter((cell) => cell.container === this.container.id && this.#open.has(cell) && isEmpty(cell));
  }

  /** Whether the cell was already made of several before the plan. */
  isLarge = ({ unit, cell }: Cell): boolean => isJoined(this.container, unit, cell);

  /** The next cell, when it is free and the partition comes out. */
  partnerOf({ container, unit, cell, span }: Cell): Cell | undefined {
    if (span > 1 || !canJoin(this.container, unit, cell)) return undefined;
    return this.#cells.find((one) => one.container === container && one.unit === unit && one.cell === cell + 1
      && this.#open.has(one) && isEmpty(one));
  }

  /** Makes one cell of this one and the next, under the number of the first. */
  join(cell: Cell): boolean {
    const next = this.partnerOf(cell);
    if (!next) return false;
    cell.span = 2;
    cell.capacity += next.capacity;
    cell.inside = joinedInside(this.container.inside, 2);
    this.#cells.splice(this.#cells.indexOf(next), 1);
    this.#open.delete(next);
    return true;
  }

  /** A free cell, or one made of two: already so, or by taking a partition out. */
  next(isDouble: boolean): Cell | undefined {
    const free = this.free();
    return free.find((cell) => this.isLarge(cell) === isDouble) ?? (isDouble ? free.find((cell) => this.join(cell)) : undefined);
  }
}

interface Wish {
  lot: Lot;
  isDouble: boolean;
  /** How many cells, or doubles, it takes. */
  need: number;
  /** The litres of its largest piece, and how many pieces each cell would hold. */
  size: number;
  worth: number;
}

/** What a part would take of these cells; nothing when it is not common, or too large for them. */
function wishOf(lot: Lot, container: Container, capacity: number, settings: FamilySettings): Wish | undefined {
  const quantity = lot.members.reduce((sum, { piece }) => sum + piece.quantity, 0);
  const size = largestIn(lot);
  const limit = settings.commonUpTo / CUBIC_CM;
  if ((limit > 0 && size > limit + EPSILON) || quantity < settings.commonFrom || familyOfLot(lot, settings) === 'figures') return undefined;
  const litres = litresLeft(lot);
  const isInOne = lotFits(lot, container.inside);
  const isInTwo = !!container.removable && lotFits(lot, joinedInside(container.inside, 2));
  const isSingle = isInOne && litres <= capacity + EPSILON;
  if (!isSingle && !isInTwo && !isInOne) return undefined;
  const room = isInTwo ? 2 * capacity : capacity;
  // Cut over several cells, a part leaves in each one a hole that is at most as large as a piece.
  const need = isSingle || litres <= room + EPSILON ? 1 : Math.ceil(litres / Math.max(room - size, EPSILON));
  const isDouble = isInTwo && !isSingle;
  const taken = need * (isDouble ? 2 : 1);
  return taken > MOST_CELLS ? undefined : { lot, isDouble, need, size, worth: quantity / taken };
}

/** Those that the cells can take. A part that finds no room leaves its turn to the next one. */
function granted(wishes: Wish[], cells: CommonCells): Wish[] {
  const free = cells.free();
  const large = free.filter(cells.isLarge).length;
  const single = free.length - large;
  const pairs = free.filter((cell) => !cells.isLarge(cell) && cells.partnerOf(cell)).length;
  let [singles, doubles] = [0, 0];
  return wishes.filter(({ isDouble, need }) => {
    const [wanted, wantedDoubles] = isDouble ? [singles, doubles + need] : [singles + need, doubles];
    const opened = Math.max(0, wantedDoubles - large);
    if (opened > pairs || wanted > single - 2 * opened) return false;
    [singles, doubles] = [wanted, wantedDoubles];
    return true;
  });
}

/** Gives their cells to the common parts. `capacity`: what one cell may hold. */
export function placeCommon(lots: Lot[], cells: CommonCells, capacity: number, settings: FamilySettings): void {
  if (!cells.free().length) return;
  const wishes = lots.map((lot) => wishOf(lot, cells.container, capacity, settings))
    .filter((wish) => wish !== undefined)
    .sort((a, b) => a.size - b.size || b.worth - a.worth || compareNumbers(a.lot.base, b.lot.base));
  const inOrder = byShape(settings);
  // The doubles first: a part alone in a cell would keep it from its partner.
  const kept = granted(wishes, cells).sort((a, b) => Number(b.isDouble) - Number(a.isDouble) || inOrder(a.lot, b.lot));
  for (const { lot, isDouble, need } of kept)
    for (let i = 0; i < need; i++) {
      const cell = cells.next(isDouble);
      if (cell) putUpTo(cell, lot, roomIn(cell));
    }
}
