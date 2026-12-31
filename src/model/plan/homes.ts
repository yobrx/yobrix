// Where a part goes, whether it is in the plan or not.
import type { Catalogue } from '../catalogue/catalogue.ts';
import { notOwned } from '../parts/parts.ts';
import type { Project } from '../project/project.ts';
import { pieceOf } from './items.ts';
import { likelyCell } from './kin.ts';
import { placesOf } from './places.ts';
import type { Cell, Plan } from './types.ts';

export type Homes = ReturnType<typeof homesOf>;
export function homesOf({ project, plan, catalogue }: { project: Project; plan: Plan; catalogue: Catalogue }) {
  const places = placesOf(plan);
  return {
    isKnown: (number: string): boolean => places.has(number),
    /** All the cells that hold it. */
    placesOf: (number: string): Cell[] => places.get(number) ?? [],
    /** The first of them. A part that the plan does not know goes with those like it, which is not sure. */
    homeOf: (number: string): Cell | null => {
      const part = places.has(number) ? undefined : catalogue.part(number);
      return places.get(number)?.[0] ?? (part ? likelyCell(plan.cells, project, part.category, pieceOf(notOwned(part))) : null);
    },
  };
}
