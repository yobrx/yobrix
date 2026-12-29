// From the parts of a collection to what a plan sorts.
import type { PartTotal } from '../parts/parts.ts';
import type { Item, Piece } from './types.ts';

/** Whether a category stays together, or each part goes where it is best. */
export type Grouping = 'category' | 'part';

const CUBIC_MM = 1e6;

function pieceOf({ number, name, base, quantity, size }: PartTotal): Piece {
  const volume = size ? size.length * size.width * size.height : 0;
  return { part: number, name, base, quantity, litres: volume / CUBIC_MM, size };
}

const litresOf = ({ quantity, size }: PartTotal): number =>
  (size ? size.length * size.width * size.height * quantity : 0) / CUBIC_MM;

/** What can be sorted. A part whose measures are not known is left out: see `unmeasured`. */
export function itemsOf(parts: PartTotal[], grouping: Grouping): Item[] {
  const known = parts.filter(({ size }) => size);
  if (grouping === 'part')
    return known.map((part) => ({
      label: `${part.number} ${part.name}`, category: part.category, litres: litresOf(part), pieces: [pieceOf(part)],
    }));
  const items = new Map<string, Item>();
  for (const part of known) {
    const item = items.get(part.category) ?? { label: part.category, category: part.category, litres: 0, pieces: [] };
    item.litres += litresOf(part);
    item.pieces.push(pieceOf(part));
    items.set(part.category, item);
  }
  return [...items.values()].filter(({ litres }) => litres > 0);
}

/** The parts that no plan can place, for want of their measures. */
export const unmeasured = (parts: PartTotal[]): PartTotal[] => parts.filter(({ size }) => !size);
