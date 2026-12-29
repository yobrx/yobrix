// The list in pictures: what goes in each place, drawn as on its label, one place after another.
import type { Container } from '../containers/containers.ts';
import { unitKey } from '../containers/nesting.ts';
import type { Plan } from '../plan/types.ts';
import type { Contents, Filled } from './contents.ts';
import { type Unit, carriedBoxes, nothingIn } from './labels.ts';
import { byCode, listByPlace } from './lists.ts';
import { type Tile, tilesOf } from './tiles.ts';

export interface Pictured extends Unit {
  filled: Filled;
  /** All of them, those that there is the most of to sort now first. */
  tiles: Tile[];
  /** The boxes packed in this one, by their codes. */
  carried: Unit[];
}

/** By the codes written on the boxes. A box that only holds other boxes is there too: it is one to look in. */
export function inPictures(contents: Contents, plan: Plan, containers: Container[], withVariants: boolean): Pictured[] {
  const known = new Map(containers.map((one) => [one.id, one]));
  const carried = carriedBoxes(containers);
  const places = listByPlace(contents, plan, containers);
  const full = new Set(places.map(({ cell }) => unitKey(cell)));
  const hosts = containers.flatMap((one) => Array.from({ length: one.count }, (_, i) => nothingIn(one, i + 1)))
    .filter(({ cell }) => carried.has(unitKey(cell)) && !full.has(unitKey(cell)));
  const compare = byCode(containers);
  return [...places, ...hosts].sort((a, b) => compare(a.cell, b.cell)).flatMap((filled): Pictured[] => {
    const { container: id, unit } = filled.cell;
    const container = known.get(id);
    if (!container) return [];
    const tiles = tilesOf(filled.parts, withVariants).sort((a, b) => b.now - a.now || b.quantity - a.quantity);
    return [{ container, unit, filled, tiles, carried: carried.get(unitKey({ container: id, unit })) ?? [] }];
  });
}
