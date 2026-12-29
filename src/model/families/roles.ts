// What each container is for when one sorts by family. Those that have no role are in reserve: they serve when a family overflows.
import { type Container, isUsed } from '../containers/containers.ts';
import type { FamilySettings } from './families.ts';

export interface Roles {
  /** The cells of the common parts, one part in each. */
  common?: string;
  /** The boxes of the families. */
  boxes?: string;
  /** The bags of the large parts. */
  bulk?: string;
}

/**
 * Those that the person named, if they are used. Else the smallest cells are for the common parts; and of the plain containers, the one
 * there are the most of is for the families when it has a size, and for the large parts when it has none.
 */
export function rolesOf(containers: Container[], settings: FamilySettings): Roles {
  const used = containers.filter(({ aside }) => !aside).sort((a, b) => a.litres - b.litres);
  const named = (id: string | undefined) => used.find((one) => one.id === id);
  const common = (named(settings.common) ?? used.find(({ cells }) => cells > 1))?.id;
  const plain = used.toSorted((a, b) => b.count - a.count || a.litres - b.litres).filter(({ id }) => id !== common);
  const boxes = (named(settings.boxes) ?? plain.find(({ cells, inside }) => cells === 1 && inside) ?? plain[0])?.id;
  const bulk = (named(settings.bulk) ?? plain.find(({ id, inside }) => id !== boxes && !inside))?.id;
  return { common, boxes, bulk };
}

/** How many units of a container may serve. */
export const unitsUsed = (container: Container): number =>
  Array.from({ length: container.count }, (_, i) => i + 1).filter((unit) => isUsed({ ...container, cellsAside: [] }, unit, 1)).length;
