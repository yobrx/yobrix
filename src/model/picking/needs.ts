// What it takes to build a model: the parts of a set, or those of a list that Rebrickable wrote for another model.
import type { Catalogue } from '../catalogue/catalogue.ts';
import { rowsOf } from '../catalogue/csv.ts';

/** Parts of one sort and one colour. */
export interface Need { number: string; colour: number; quantity: number }
export interface Model {
  /** Tells it from the others: the number of the set, or the name of the list. */
  key: string;
  name: string;
  needs: Need[];
}
export type InColour = Pick<Need, 'number' | 'colour'>;
/** Tells a part in one colour from the same in another. */
export const needKey = ({ number, colour }: InColour): string => `${number} ${colour}`;

/** The same part in the same colour is taken once. Stickers are in no box. */
function added(all: Need[], catalogue: Catalogue): Need[] {
  const sums = new Map<string, Need>();
  for (const need of all) {
    if (!(need.quantity > 0) || catalogue.part(need.number)?.category === 'Stickers') continue;
    const key = needKey(need);
    sums.set(key, { ...need, quantity: need.quantity + (sums.get(key)?.quantity ?? 0) });
  }
  return [...sums.values()];
}

/** A set, without its spare parts; null when it is not known. */
export async function modelOf(said: string, catalogue: Catalogue): Promise<Model | null> {
  const set = catalogue.set(said);
  const content = await catalogue.content(said);
  if (!set || !content) return null;
  const all = Array.from({ length: content.length / 4 }, (_, i): Need => {
    const [place, colour, quantity] = content.slice(i * 4);
    return { number: catalogue.partAt(place).number, colour, quantity };
  });
  return { key: set.number, name: set.name, needs: added(all, catalogue) };
}

/** A list of parts as Rebrickable writes it. Fails when it is anything else. */
export function modelIn(text: string, name: string, catalogue: Catalogue): Model {
  const rows = [...rowsOf(text, name, ['Part', 'Color', 'Quantity'])];
  const all = rows.map(([number, colour, quantity]) => ({ number, colour: Number(colour), quantity: Number(quantity) }));
  const needs = added(all, catalogue);
  if (!needs.length) throw new Error(`${name}: no part`);
  return { key: `list ${name}`, name, needs };
}
