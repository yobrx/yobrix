// Sorting by family, as a person would do it by hand:
//   1. a part that a rule already placed is joined by the rest of it, as long as there is room;
//   2. a common part has a cell of its own, or two whose partition is taken out;
//   3. each family has its boxes, filled in an order that one sees, and the large parts have the bags;
//   4. a family that overflows takes the containers in reserve;
//   5. as a last resort, what is left is mixed where there is room.
import type { Container } from '../containers/containers.ts';
import { EPSILON, type Lot, hasLeft, leftOver, litresLeft, lotFits, lotsOf, putAll, putUpTo } from '../plan/lots.ts';
import { spread } from '../plan/spread.ts';
import type { Cell, Item } from '../plan/types.ts';
import { CommonCells, isEmpty, placeCommon, roomIn } from './common.ts';
import { FAMILIES, type Family, type FamilySettings, isBulky } from './families.ts';
import { familyOfLot, loadsOf } from './loads.ts';
import { familiesIn } from './report.ts';
import { type Roles, rolesOf } from './roles.ts';

interface Work {
  settings: FamilySettings;
  roles: Roles;
  /** The cells that may still receive something. */
  open: () => Cell[];
  familyOfCell: Map<Cell, Family>;
}

/** The rest of a part joins what is already there. */
function joinTheirOwn(lots: Lot[], open: Cell[], common: CommonCells | null): void {
  const where = new Map<string, Set<Cell>>();
  for (const cell of open)
    for (const { base } of cell.items.flatMap(({ pieces }) => pieces)) where.set(base, (where.get(base) ?? new Set()).add(cell));
  for (const lot of lots)
    for (const cell of where.get(lot.base) ?? []) {
      if (!hasLeft(lot) || !lotFits(lot, cell.inside)) continue;
      if (litresLeft(lot) > roomIn(cell) + EPSILON && cell.container === common?.container.id) common.join(cell);
      putUpTo(cell, lot, roomIn(cell));
    }
}

/** How many of the empty boxes each family gets: when they run out, each one has a box before another has two. */
function shareOut(loads: Map<Family, Lot[][]>, families: Family[], boxes: number): Map<Family, number> {
  const given = new Map(families.map((family) => [family, 0]));
  for (let left = boxes, before = -1; left > 0 && left !== before;) {
    before = left;
    for (const family of families) {
      const count = given.get(family) ?? 0;
      if (left <= 0 || count >= (loads.get(family)?.length ?? 0)) continue;
      given.set(family, count + 1);
      left--;
    }
  }
  return given;
}

/** Fills the units of a container, one family in each: first the room left in those of the family, then the empty ones. */
function fill(work: Work, lots: Lot[], container: string, isWanted: (family: Family) => boolean): void {
  const { settings, familyOfCell } = work;
  const cells = work.open().filter((cell) => cell.container === container);
  const empty = cells.filter(isEmpty);
  if (!cells.length) return;
  const byFamily = new Map<Family, Lot[]>();
  for (const lot of lots.filter(hasLeft)) {
    const family = familyOfLot(lot, settings);
    if (!isWanted(family) || !lotFits(lot, cells[0].inside)) continue;
    const own = cells.find((cell) => familyOfCell.get(cell) === family && litresLeft(lot) <= roomIn(cell) + EPSILON);
    if (own) putAll(own, lot);
    if (hasLeft(lot)) byFamily.set(family, [...byFamily.get(family) ?? [], lot]);
  }
  if (!empty.length) return;
  const { capacity } = empty[0];
  const loads = new Map([...byFamily].map(([family, own]) => [family, loadsOf(own, capacity, container === work.roles.boxes, settings)]));
  const largestFirst = [...byFamily].map(([family, own]) => ({ family, litres: own.reduce((sum, lot) => sum + litresLeft(lot), 0) }))
    .sort((a, b) => b.litres - a.litres).map(({ family }) => family);
  const given = shareOut(loads, largestFirst, empty.length);
  for (const family of FAMILIES)
    for (const load of loads.get(family)?.slice(0, given.get(family)) ?? []) {
      const cell = empty.shift();
      if (!cell) return;
      for (const lot of load) putUpTo(cell, lot, roomIn(cell));
      familyOfCell.set(cell, family);
    }
}

function placeFamilies(work: Work, lots: Lot[], reserve: string[]): void {
  const { boxes, bulk } = work.roles;
  const any = () => true;
  const steps: [string | undefined, (family: Family) => boolean][] = [
    [bulk, isBulky],
    [boxes, bulk ? (family) => !isBulky(family) : any],
    [bulk, any],
    ...reserve.map((id): [string, () => boolean] => [id, any]),
    [boxes, any],
  ];
  for (const [container, isWanted] of steps) if (container) fill(work, lots, container, isWanted);
}

/** What is left is mixed: in the reserve first, for one large mixed box is better than ten spoilt ones, and in the cells last. */
function mix(work: Work, lots: Lot[], reserve: string[]): Item[] {
  const { common, boxes, bulk } = work.roles;
  let left = leftOver(lots, work.open());
  for (const containers of [reserve, [bulk], [boxes], [common]]) {
    const cells = work.open().filter(({ container }) => containers.includes(container));
    if (left.length && cells.length) left = spread(left.map(({ reason: _, ...item }) => item), cells);
  }
  return left;
}

export interface FamilyPlaces {
  /** Every cell of the plan. Two that are joined become one, in place. */
  cells: Cell[];
  /** Those that no rule keeps. */
  free: Cell[];
  /** The containers that are used. */
  containers: Container[];
  /** What a cell of a container may hold. */
  fill: number;
  settings: FamilySettings;
}

/** Sorts by family what the rules did not take, and gives what has no place. */
export function placeByFamily(items: Item[], { cells, free, containers, fill: share, settings }: FamilyPlaces): Item[] {
  const roles = rolesOf(containers, settings);
  const open = new Set(free);
  const work: Work = { settings, roles, open: () => cells.filter((cell) => open.has(cell)), familyOfCell: new Map() };
  for (const cell of cells) {
    const [family] = familiesIn(cell, settings);
    if (family) work.familyOfCell.set(cell, family);
  }
  const container = containers.find(({ id }) => id === roles.common);
  const common = container ? new CommonCells(container, cells, open) : null;
  const placed = new Set(cells.flatMap((cell) => cell.items.flatMap(({ pieces }) => pieces.map(({ base }) => base))));
  const reserve = containers.map(({ id }) => id).filter((id) => ![roles.common, roles.boxes, roles.bulk].includes(id));
  const lots = lotsOf(items, []);
  joinTheirOwn(lots, work.open(), common);
  // A part that is already somewhere stays with its own.
  const others = lots.filter((lot) => hasLeft(lot) && !placed.has(lot.base));
  if (common) placeCommon(others, common, common.container.litres * share, settings);
  placeFamilies(work, lots, reserve);
  return mix(work, lots, reserve);
}
