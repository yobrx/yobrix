// The parts of a collection: those of its sets, added up.
import type { Catalogue } from '../catalogue/catalogue.ts';
import type { PartInfo } from '../catalogue/types.ts';
import { compareNames } from '../order.ts';

/** A set of the collection. */
export interface OwnedSet {
  number: string;
  quantity: number;
  /** It stays built: its parts are not to sort. */
  isBuilt: boolean;
  /** Its spare parts are to sort, even when it stays built. */
  withSpares: boolean;
}

export interface PartTotal extends PartInfo {
  /** All colours together. */
  quantity: number;
  /** How many of each colour, by number of colour. */
  colours: Map<number, number>;
}

/** A part of the catalogue that nobody has. */
export const notOwned = (part: PartInfo): PartTotal => ({ ...part, quantity: 0, colours: new Map() });

export interface Collection {
  /** By category, then from the most numerous. */
  parts: PartTotal[];
  /** The numbers that the catalogue does not know. */
  unknown: string[];
}

/** By category, then from the most numerous. */
export const inOrder = (a: PartTotal, b: PartTotal): number =>
  compareNames(a.category, b.category) || b.quantity - a.quantity || compareNames(a.number, b.number);

export async function partsOfSets(sets: OwnedSet[], catalogue: Catalogue): Promise<Collection> {
  const contents = await Promise.all(sets.map(({ number }) => catalogue.content(number)));
  const totals = new Map<number, PartTotal>();
  sets.forEach((set, i) => {
    const content = contents[i] ?? [];
    for (let at = 0; at < content.length; at += 4) {
      const [place, colour, normal, spare] = content.slice(at, at + 4);
      const quantity = ((set.isBuilt ? 0 : normal) + (set.withSpares ? spare : 0)) * set.quantity;
      if (!quantity) continue;
      const total = totals.get(place) ?? { ...catalogue.partAt(place), quantity: 0, colours: new Map<number, number>() };
      total.quantity += quantity;
      total.colours.set(colour, (total.colours.get(colour) ?? 0) + quantity);
      totals.set(place, total);
    }
  });
  return {
    parts: [...totals.values()].sort(inOrder),
    unknown: sets.filter((_, i) => !contents[i]).map(({ number }) => number),
  };
}
