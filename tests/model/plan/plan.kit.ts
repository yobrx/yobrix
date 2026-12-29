// What the tests of the plan are made of: pieces, items and boxes in a few words.
import type { Container, Size } from '../../../src/model/containers/containers.ts';
import type { Cell, Item, Piece, Plan } from '../../../src/model/plan/types.ts';
import type { PlaceRule, RuleMatch, RuleTarget } from '../../../src/model/rules/rules.ts';

export const size = (length: number, width = length, height = length): Size => ({ length, width, height });

export const piece = (part: string, quantity: number, litres: number, more: Partial<Piece> = {}): Piece =>
  ({ part, name: part, base: part, quantity, litres, size: null, ...more });

export const item = (label: string, ...pieces: Piece[]): Item =>
  ({ label, category: label, litres: pieces.reduce((sum, { quantity, litres }) => sum + quantity * litres, 0), pieces });

/** `count` parts alike, named after `prefix`. */
export const many = (label: string, prefix: string, count: number, quantity: number, litres: number, inside: Size | null = null): Item =>
  item(label, ...Array.from({ length: count }, (_, i) => piece(`${prefix}${i}`, quantity, litres, { size: inside })));

export const box = (id: string, count: number, litres: number, cells = 1, inside: Size | null = null): Container =>
  ({ id, name: id, count, cells, litres, inside });

export const place = (id: string, match: RuleMatch, target: RuleTarget, more: Partial<PlaceRule> = {}): PlaceRule =>
  ({ id, on: true, kind: 'place', match, target, only: false, reserve: false, ...more });

export const labels = ({ items }: Cell): string[] => items.map(({ label }) => label);
export const partsIn = ({ items }: Pick<Cell, 'items'>): string[] => items.flatMap(({ pieces }) => pieces.map(({ part }) => part));

/** How many of each part. */
export function totals(items: Item[]): Record<string, number> {
  const all: Record<string, number> = {};
  for (const { part, quantity } of items.flatMap(({ pieces }) => pieces)) all[part] = (all[part] ?? 0) + quantity;
  return all;
}

/** What is placed and what is not: together, all that was to sort. */
export const allOf = ({ cells, unplaced }: Plan): Record<string, number> => totals([...cells.flatMap(({ items }) => items), ...unplaced]);

export const containersOf = ({ cells }: Plan, prefix: string): string[] =>
  [...new Set(cells.filter((cell) => partsIn(cell).some((part) => part.startsWith(prefix))).map(({ container }) => container))].sort();
