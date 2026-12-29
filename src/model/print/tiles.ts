// What a label shows of the parts: one picture for a part and all its variants, or one for each.
import { compareNames, compareNumbers } from '../order.ts';
import type { Placed } from './contents.ts';

export interface Tile {
  number: string;
  name: string;
  category: string;
  quantity: number;
  /** How many of them are to sort now. */
  now: number;
  /** The parts whose picture will do, the best first. */
  pictures: string[];
}

const PRINT = /(?:pr|pat|pb|px|ps|bpr|stk)\d+[a-z0-9]*$/i;
/** The bodies and the legs of the figures have a number for each colour of their arms, their hands or their feet: 973c27h03, 970c07. */
const BODY = /^(970|973|37364)[a-z]\d/;

/** The number of a part without what says its print: 15068 for 15068pr0094. */
const plainNumber = (part: string): string => BODY.exec(part)?.[1] ?? part.replace(PRINT, '');
const countOf = (parts: Placed[]): number => parts.reduce((sum, { all }) => sum + all, 0);

/** Named after the plain number that the most pieces have. A part that is alone keeps its own. */
function merged(same: Placed[]): Tile {
  const groups = [...Map.groupBy(same, ({ part }) => plainNumber(part))].sort(([, a], [, b]) => countOf(b) - countOf(a));
  const [number, most] = groups[0];
  const isPlain = ({ part }: Placed) => Number(part === number);
  const ordered = [...most].sort((a, b) => isPlain(b) - isPlain(a) || b.all - a.all);
  const others = groups.slice(1).flatMap(([, parts]) => parts);
  return {
    number: same.length > 1 ? number : same[0].part,
    name: ordered[0].name,
    category: ordered[0].category,
    quantity: countOf(same),
    now: same.reduce((sum, { now }) => sum + now, 0),
    pictures: [...ordered, ...others].map(({ part }) => part),
  };
}

/** By category, then by number. */
export function tilesOf(parts: Placed[], withVariants: boolean): Tile[] {
  const sorted = [...parts].sort((a, b) => compareNames(a.category, b.category) || compareNumbers(a.part, b.part));
  // By the plain number too: a base may be missing from the catalogue, and each print is then its own.
  const groups = Map.groupBy(sorted, ({ part, base }) => (withVariants ? part : plainNumber(base)));
  return [...groups.values()].map(merged);
}
