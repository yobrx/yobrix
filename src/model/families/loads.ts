// A family cut in loads, one a box, in an order that one sees: a person who looks for a part knows which box to open.
import { compareNumbers, compareRanks } from '../order.ts';
import { EPSILON, type Lot, litresLeft } from '../plan/lots.ts';
import { FAMILIES, type FamilySettings, familyOf, footprintOf, groupOf, studsOf } from './families.ts';

const first = ({ members }: Lot) => members[0].piece;
const lotGroup = (lot: Lot): number => groupOf(lot.category, first(lot));
const lotStuds = (lot: Lot): number => studsOf(first(lot));

export const familyOfLot = (lot: Lot, { moved }: FamilySettings) => familyOf(lot.category, first(lot).size, moved);
export const largestIn = ({ members }: Lot): number => Math.max(0, ...members.map(({ piece }) => piece.litres));

/** Family by family, then by group, width, length and number. */
export function byShape(settings: FamilySettings): (a: Lot, b: Lot) => number {
  const rank = (lot: Lot) => [FAMILIES.indexOf(familyOfLot(lot, settings)), lotGroup(lot), ...footprintOf(first(lot))];
  return (a, b) => compareRanks(rank(a), rank(b)) || compareNumbers(a.base, b.base);
}

function byLength(a: Lot, b: Lot): number {
  const rank = (lot: Lot) => [lotStuds(lot), ...footprintOf(first(lot))];
  return compareRanks(rank(a), rank(b)) || compareNumbers(a.base, b.base);
}

/** One after the other. A part is only cut when it is more than a whole box by itself; it is then in each of its loads. */
function cut(lots: Lot[], capacity: number): Lot[][] {
  const loads: Lot[][] = [];
  let load: Lot[] = [];
  let room = capacity;
  const close = (next: Lot[]) => {
    loads.push(load);
    load = next;
    room = capacity;
  };
  for (const lot of lots) {
    let litres = litresLeft(lot);
    const largest = largestIn(lot);
    if (litres > room + EPSILON && load.length) close([]);
    load.push(lot);
    while (litres > room + EPSILON && room > largest) {
      litres -= room - largest;
      close([lot]);
    }
    room -= litres;
  }
  return load.length ? [...loads, load] : loads;
}

/** All the parts of a length in one box, when it does not take one box more. */
function cutByLength(lots: Lot[], capacity: number): Lot[][] {
  const loads: Lot[][] = [];
  let load: Lot[] = [];
  let litres = 0;
  for (const same of Map.groupBy(lots, lotStuds).values()) {
    const more = same.reduce((sum, lot) => sum + litresLeft(lot), 0);
    if (load.length && litres + more > capacity + EPSILON) {
      loads.push(...cut(load, capacity));
      load = [];
      litres = 0;
    }
    load.push(...same);
    litres += more;
  }
  if (load.length) loads.push(...cut(load, capacity));
  const anyhow = cut(lots, capacity);
  return loads.length <= anyhow.length ? loads : anyhow;
}

/**
 * The loads of a family. In boxes, from the shortest part to the longest, which one counts by hand; in bags, by width, which fills them
 * better. A group starts a load of its own when it does not take one more.
 */
export function loadsOf(lots: Lot[], capacity: number, isInBoxes: boolean, settings: FamilySettings): Lot[][] {
  const inOrder = lots.toSorted(isInBoxes ? byLength : byShape(settings));
  const cutting = isInBoxes ? cutByLength : cut;
  const groups = [...Map.groupBy(inOrder, lotGroup)].sort(([a], [b]) => a - b);
  const together = cutting(inOrder, capacity);
  const apart = groups.flatMap(([, group]) => cutting(group, capacity));
  return apart.length <= together.length ? apart : together;
}
