// What a plan by family tells: what is in each cell, the partitions to take out, and how many boxes it takes to mix nothing.
import type { Container } from '../containers/containers.ts';
import { isJoined } from '../containers/partitions.ts';
import type { Cell } from '../plan/types.ts';
import { type Family, type FamilySettings, familyOf } from './families.ts';

/** The families of a cell, from the one that takes the most room. More than one: they are mixed, for want of room or by a rule. */
export function familiesIn({ items }: Pick<Cell, 'items'>, { moved }: Pick<FamilySettings, 'moved'>): Family[] {
  const litres = new Map<Family, number>();
  for (const { category, pieces } of items)
    for (const { size, litres: each, quantity } of pieces) {
      const family = familyOf(category, size, moved);
      litres.set(family, (litres.get(family) ?? 0) + each * quantity);
    }
  return [...litres].sort(([, a], [, b]) => b - a).map(([family]) => family);
}

/** The cells that the plan makes of two, and whose partition is still in: it is to take out. */
export function partitionsToRemove(cells: Cell[], containers: Container[]): Cell[] {
  const byId = new Map(containers.map((one) => [one.id, one]));
  return cells.filter(({ container, unit, cell, span, items }) => {
    const own = byId.get(container);
    return own && items.length && span > 1 && !isJoined(own, unit, cell);
  });
}
