// From the parts of a collection to what a plan sorts.
import type { PartTotal } from '../parts/parts.ts';
import type { Item, Piece } from './types.ts';

/** Whether a category stays together, or each part goes where it is best. */
export type Grouping = 'category' | 'part';

const CUBIC_MM = 1e6;

/** A sheet of stickers is not sorted with the parts: nobody looks for its place. */
export const isSticker = ({ category }: Pick<PartTotal, 'category'>): boolean => category === 'Stickers';

export function pieceOf({ number, name, base, quantity, size }: PartTotal): Piece {
  const volume = size ? size.length * size.width * size.height : 0;
  return { part: number, name, base, quantity, litres: volume / CUBIC_MM, size };
}

const litresOf = ({ quantity, size }: PartTotal): number =>
  (size ? size.length * size.width * size.height * quantity : 0) / CUBIC_MM;

/** What there is to sort. A part whose measures are not known takes no room, and goes with those like it: see `kin.ts`. */
export function itemsOf(parts: PartTotal[], grouping: Grouping): Item[] {
  const wanted = parts.filter((part) => part.size || !isSticker(part));
  if (grouping === 'part')
    return wanted.map((part) => ({
      label: `${part.number} ${part.name}`, category: part.category, litres: litresOf(part), pieces: [pieceOf(part)],
    }));
  const items = new Map<string, Item>();
  for (const part of wanted) {
    const item = items.get(part.category) ?? { label: part.category, category: part.category, litres: 0, pieces: [] };
    item.litres += litresOf(part);
    item.pieces.push(pieceOf(part));
    items.set(part.category, item);
  }
  return [...items.values()];
}

/** The parts to sort whose measures are not known: nothing says that they go in the cell they are given. */
export const unmeasured = (parts: PartTotal[]): PartTotal[] => parts.filter((part) => !part.size && !isSticker(part));
