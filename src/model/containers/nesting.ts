// The boxes packed in other boxes, to carry them: one level only, what is in a box holds no other. They take room from the loose parts.
import { type Container, type Size, type UnitPlace } from './containers.ts';
import { allGoIn } from './packing.ts';

/** What a box has more outside than inside, when nothing tells it: two sides, then the bottom and the lid. */
const SIDES = 10;
const LID = 8;
const CUBIC_MM = 1e6;
const EPSILON = 1e-9;

export const unitKey = ({ container, unit }: UnitPlace): string => `${container}#${unit}`;

/** The outside of a unit; null for a bag, or when nothing tells it. */
function outsideOf({ cells, inside, top }: Container): Size | null {
  if (!inside || (cells > 1 && !top)) return null;
  const height = inside.height + LID;
  if (cells > 1 && top) return { ...top, height };
  return { length: Math.max(top?.length ?? 0, inside.length + SIDES), width: Math.max(top?.width ?? 0, inside.width + SIDES), height };
}

function litresOf(container: Container): number {
  const outside = outsideOf(container);
  return outside ? outside.length * outside.width * outside.height / CUBIC_MM : container.litres * container.cells;
}

interface Host {
  host: Container;
  unit: number;
  contents: Container[];
  /** The same, box by box. */
  units: UnitPlace[];
}

/** What each unit carries. A link to a box that is not there any more counts for nothing, and is not lost: the box may come back. */
function hostsOf(containers: Container[]): Map<string, Host> {
  const links = containers.flatMap((own) => Object.entries(own.packedIn ?? {}).map(([unit, place]) => ({ own, unit: Number(unit), place })))
    .filter(({ own, unit }) => unit <= own.count);
  const packed = new Set(links.map(({ own, unit }) => unitKey({ container: own.id, unit })));
  const hosts = new Map<string, Host>();
  for (const { own, unit, place } of links) {
    const key = unitKey(place);
    const host = containers.find(({ id }) => id === place.container);
    if (!host || host.cells > 1 || place.unit > host.count || packed.has(key)) continue;
    const known = hosts.get(key) ?? { host, unit: place.unit, contents: [], units: [] };
    known.contents.push(own);
    known.units.push({ container: own.id, unit });
    hosts.set(key, known);
  }
  return hosts;
}

/** The litres that the boxes take in each unit that carries some, by `unitKey`. */
export const takenIn = (containers: Container[]): Map<string, number> =>
  new Map([...hostsOf(containers)].map(([key, { contents }]) => [key, contents.reduce((sum, one) => sum + litresOf(one), 0)]));

/** The boxes that each unit carries, by `unitKey`. */
export const carriedIn = (containers: Container[]): Map<string, UnitPlace[]> =>
  new Map([...hostsOf(containers)].map(([key, { units }]) => [key, units]));

function isHeld({ host, contents }: Host): boolean {
  if (contents.reduce((sum, one) => sum + litresOf(one), 0) > host.litres + EPSILON) return false;
  return !host.inside || allGoIn(host.inside, contents.map(outsideOf).filter((one) => one !== null));
}

/** The units that carry more boxes than they seem to hold. "Seem": the outside of a box is a guess unless its top is known. */
export const overpacked = (containers: Container[]): UnitPlace[] =>
  [...hostsOf(containers).values()].filter((one) => !isHeld(one)).map(({ host, unit }) => ({ container: host.id, unit }));
