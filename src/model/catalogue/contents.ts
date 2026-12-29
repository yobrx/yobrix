// What a set holds, all told: its parts, those of its figures, and those of the sets it is made of.
import type { Content } from './types.ts';

/** The list of the parts of a set, or of a figure. */
export interface Inventory {
  id: number;
  version: number;
  owner: string;
}

export interface InventoryLine {
  part: number;
  colour: number;
  quantity: number;
  isSpare: boolean;
}

/** What a list holds besides parts. */
export interface Inside {
  owner: string;
  quantity: number;
}

export interface Inventories {
  lists: Inventory[];
  parts: Map<number, InventoryLine[]>;
  figures: Map<number, Inside[]>;
  sets: Map<number, Inside[]>;
}

/** Sets within sets: past that, the catalogue would go round in circles. */
const NESTED = 5;
const FIGURES = 20;

/** Gives the content of any set, or null when the catalogue has no list for it. The first version of a list is the one that counts. */
export function contentsOf({ lists, parts, figures, sets }: Inventories): (set: string) => Content | null {
  const first = new Map<string, Inventory>();
  for (const list of lists) if (list.version < (first.get(list.owner)?.version ?? Infinity)) first.set(list.owner, list);

  /** How many times each list is counted. */
  const count = (owner: string, times: number, depth: number, counts: Map<number, number>): void => {
    const list = first.get(owner);
    if (!list || depth > FIGURES) return;
    counts.set(list.id, (counts.get(list.id) ?? 0) + times);
    for (const one of figures.get(list.id) ?? []) count(one.owner, times * one.quantity, depth + 1, counts);
    if (depth < NESTED) for (const one of sets.get(list.id) ?? []) count(one.owner, times * one.quantity, depth + 1, counts);
  };

  return (set) => {
    if (!first.has(set)) return null;
    const counts = new Map<number, number>();
    count(set, 1, 0, counts);
    const found = new Map<string, [number, number, number, number]>();
    for (const [id, times] of counts)
      for (const { part, colour, quantity, isSpare } of parts.get(id) ?? []) {
        const key = `${part} ${colour}`;
        const line = found.get(key) ?? [part, colour, 0, 0];
        line[isSpare ? 3 : 2] += quantity * times;
        found.set(key, line);
      }
    return [...found.values()].flat();
  };
}
