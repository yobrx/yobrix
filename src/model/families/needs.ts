// How many boxes it takes: the same plan with as many as one likes, and those that serve are counted.
import { makePlan, type PlanSettings } from '../plan/plan.ts';
import type { Item } from '../plan/types.ts';
import { rolesOf, unitsUsed } from './roles.ts';

const MORE_UNITS = 200;
const MORE_CELLS = 2000;

export interface Need {
  container: string;
  /** How many units are used today, and how many it takes. */
  has: number;
  takes: number;
}

/** For the cells of the common parts and the boxes of the families. The bags stay those one has: the rest goes to the reserve. */
export function needsOf(items: Item[], settings: PlanSettings): Need[] {
  if (!settings.families) return [];
  const { common, boxes } = rolesOf(settings.containers, settings.families);
  const containers = settings.containers.map((one) => ([common, boxes].includes(one.id)
    ? { ...one, count: one.count + Math.min(MORE_UNITS, Math.floor(MORE_CELLS / one.cells)) } : one));
  const { cells } = makePlan(items, { ...settings, containers, held: [] });
  return settings.containers.filter(({ id }) => [common, boxes].includes(id)).map((one) => ({
    container: one.id,
    has: unitsUsed(one),
    takes: new Set(cells.filter((cell) => cell.container === one.id && cell.items.length).map(({ unit }) => unit)).size,
  }));
}
