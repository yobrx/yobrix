// The parts that people usually have, and how many of each: counted in all the sets of the catalogue, for whoever does not list theirs.
import { type CatalogueFile, type Content, type Shard } from '../catalogue/types.ts';
import type { PartTotal } from './parts.ts';

export const USUAL_FILE = 'usual.json.gz';
/** `usual.json.gz`: the place of a part, how many of it there are in a million, and again; the most numerous first. */
export type Usual = number[];

/** What came before is seldom in a tub of today. */
const SINCE = 2005;
/** A smaller one is a key ring or a bag of spare parts. */
const LEAST = 20;
/** A set counts for no more than that: a picture made of one part ten thousand times is no usual set. */
const MOST = 1000;
/** They make 95 parts out of 100; the others are each in a few sets. */
const KINDS = 1500;
const MILLION = 1e6;
/** What does not go with the usual bricks, or is not sorted. */
const APART = new Set([
  'Duplo, Quatro and Primo', 'Non-Buildable Figures (Duplo, Fabuland, etc)', 'Belville, Scala and Fabuland', 'Znap', 'Clikits', 'HO Scale',
  'Modulex', 'Stickers', 'Pen & Watch', 'Non-System Parts', 'Unknown',
]);

const sizeOf = (content: Content): number => {
  let sum = 0;
  for (let at = 2; at < content.length; at += 4) sum += content[at];
  return sum;
};

/** A part and its variants are one here, under the number that is seen the most. */
export function usualIn({ categories, parts, sets }: CatalogueFile, shards: Iterable<Shard>): Usual {
  const years = new Map(sets.number.map((number, i) => [number, sets.year[i]]));
  /** By place of the base: how many of each variant. */
  const seen = new Map<number, Map<number, number>>();
  for (const shard of shards)
    for (const [number, content] of Object.entries(shard)) {
      const size = sizeOf(content);
      if ((years.get(number) ?? 0) < SINCE || size < LEAST) continue;
      const weight = Math.min(1, MOST / size);
      for (let at = 0; at < content.length; at += 4) {
        const place = content[at];
        if (APART.has(categories[parts.category[place]])) continue;
        const variants = seen.get(parts.base[place]) ?? new Map<number, number>();
        variants.set(place, (variants.get(place) ?? 0) + content[at + 2] * weight);
        seen.set(parts.base[place], variants);
      }
    }
  const all = [...seen.values()].map((variants) => {
    const [[place]] = [...variants].sort(([a, many], [b, more]) => more - many || a - b);
    return { place, count: [...variants.values()].reduce((sum, count) => sum + count, 0) };
  }).sort((a, b) => b.count - a.count || a.place - b.place).slice(0, KINDS);
  const total = all.reduce((sum, { count }) => sum + count, 0);
  return all.flatMap(({ place, count }) => [place, Math.max(1, Math.round(count / total * MILLION))]);
}

const CUBIC_MM = 1e6;
/** The part of the room that one of each kind may take: in a small room, only the most usual kinds are counted. */
const ONE_OF_EACH = 0.4;
type Known = Omit<PartTotal, 'quantity' | 'colours'>;
const litresOf = ({ size }: Known): number => (size ? size.length * size.width * size.height / CUBIC_MM : 0);

/** As many of them as take these litres: one of each kind, then more of those that are seen the most. */
export function usualParts(usual: Usual, partAt: (place: number) => Known, litres: number): PartTotal[] {
  const kinds: { part: Known; share: number }[] = [];
  let ones = 0;
  for (let at = 0; at < usual.length; at += 2) {
    const part = partAt(usual[at]);
    if (ones + litresOf(part) > litres * ONE_OF_EACH) continue;
    ones += litresOf(part);
    kinds.push({ part, share: usual[at + 1] / MILLION });
  }
  const average = kinds.reduce((sum, { part, share }) => sum + litresOf(part) * share, 0);
  const others = average ? (litres - ones) / average : 0;
  return others > 0 ? kinds.map(({ part, share }) => ({ ...part, quantity: 1 + Math.floor(share * others), colours: new Map() })) : [];
}
