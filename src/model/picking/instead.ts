// What can take the place of a part that is not found, among those that the model leaves: from the nearest to the least near.
import type { Catalogue } from '../catalogue/catalogue.ts';
import type { PartTotal } from '../parts/parts.ts';
import { type InColour, type Need, needKey } from './needs.ts';
import { farFrom, isClear } from './shades.ts';

export interface Instead extends InColour {
  /** How many make one of those that are not found. */
  each: number;
  /** How many are left at most, once the model has its own. */
  left: number;
  why: 'mould' | 'plain' | 'print' | 'several' | 'colour';
}

/** How many are proposed; among them, how many ways to put small ones together, and how many other colours. */
const [MOST, WAYS, COLOURS] = [4, 2, 2];
/** More small parts than that in place of one do not hold together. */
const PIECES = 4;
const BASIC = /^(Brick|Plate|Tile) (\d+) x (\d+)(?: with Groove)?$/;
const PRINT = /(pr|pat|pb)\d/;

interface Basic { number: string; sort: string; wide: number; long: number }
function basicOf({ number, name }: { number: string; name: string }): Basic[] {
  const [, sort, wide, long] = BASIC.exec(name) ?? [];
  return sort ? [{ number, sort, wide: Number(wide), long: Number(long) }] : [];
}
/** How many of the small ones cover the large one; 0 when they do not. */
function covering(small: Basic, large: Basic): number {
  if (small.sort !== large.sort) return 0;
  const ways = [[small.wide, small.long], [small.long, small.wide]];
  const isFit = ways.some(([wide, long]) => large.wide % wide === 0 && large.long % long === 0);
  const count = large.wide * large.long / (small.wide * small.long);
  return isFit && count > 1 && count <= PIECES ? count : 0;
}

/** `owned`: the parts that are loose. `alike`: see `Catalogue.alike`. */
export function insteadsFrom(
  catalogue: Catalogue, owned: PartTotal[], needs: Need[], alike: ReadonlyMap<string, string[]>,
): (need: Need) => Instead[] {
  const wanted = new Map(needs.map((need) => [needKey(need), need.quantity]));
  const stock = new Map(owned.map((part) => [part.number, part]));
  const versions = Map.groupBy(owned, ({ base }) => base);
  const basics = owned.flatMap(basicOf);
  const leftOf = (one: InColour) => Math.max(0, (stock.get(one.number)?.colours.get(one.colour) ?? 0) - (wanted.get(needKey(one)) ?? 0));

  return ({ number, colour, quantity }) => {
    const part = catalogue.part(number);
    if (!part) return [];
    const taken = new Set([number]);
    /** Those of which there are enough come first, then those of which there are the most. */
    const some = (all: Pick<Instead, 'number' | 'each' | 'why'>[]): Instead[] => all
      .map((one) => ({ ...one, colour, left: leftOf({ number: one.number, colour }) }))
      .filter((one) => one.left >= one.each && !taken.has(one.number) && taken.add(one.number))
      .toSorted((a, b) => Number(b.left >= b.each * quantity) - Number(a.left >= a.each * quantity) || b.left - a.left);
    const moulds = some((alike.get(number) ?? []).map((other) => ({ number: other, each: 1, why: 'mould' })));
    const prints = some((versions.get(part.base) ?? []).map((other) => ({
      number: other.number, each: 1, why: PRINT.test(other.number) ? 'print' : PRINT.test(number) ? 'plain' : 'mould',
    })));
    const [large] = basicOf(part);
    const covers = large ? basics.map((one) => ({ number: one.number, each: covering(one, large), why: 'several' as const })) : [];
    const small = some(covers.filter(({ each }) => each));
    const ways = small.toSorted((a, b) => a.each - b.each).slice(0, WAYS);
    return [...moulds, ...prints, ...ways, ...inOtherColours({ number, colour })].slice(0, MOST);
  };

  function inOtherColours({ number, colour }: InColour): Instead[] {
    const own = catalogue.colours.get(colour);
    return !own ? [] : [...stock.get(number)?.colours.keys() ?? []].flatMap((id) => {
      const other = catalogue.colours.get(id);
      const left = leftOf({ number, colour: id });
      return other && id !== colour && left && isClear(other) === isClear(own) ? [{ far: farFrom(own, other), id, left }] : [];
    }).toSorted((a, b) => a.far - b.far).slice(0, COLOURS).map(({ id, left }) => ({ number, colour: id, each: 1, left, why: 'colour' }));
  }
}
