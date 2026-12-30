// What there is to sort in a project: the parts of its sets, and the usual ones when the person has others than those.
import type { Catalogue } from '../catalogue/catalogue.ts';
import { takenIn } from '../containers/nesting.ts';
import { type Collection, type PartTotal, inOrder, partsOfSets } from '../parts/parts.ts';
import { usualParts } from '../parts/usual.ts';
import { pieceOf } from '../plan/items.ts';
import { cellsOf } from '../plan/plan.ts';
import type { Project } from './project.ts';

/** How much of its room a box is counted for: each family is to find its place, and one's own parts are never quite the usual ones. */
const SHARE = 0.6;
/** Less in a case: a part that is as long as a hand does not go in its cells. */
const SHARE_OF_CASE = 0.4;

type Asked = Pick<Project, 'sets' | 'containers' | 'fill' | 'withUsual'>;

/** The litres to fill with usual parts, once those of the sets have theirs. */
function litresLeft({ containers, fill }: Asked, parts: PartTotal[]): number {
  const cases = new Set(containers.filter(({ cells }) => cells > 1).map(({ id }) => id));
  const cells = cellsOf(containers.filter(({ aside }) => !aside), fill, { taken: takenIn(containers) });
  const room = cells.reduce((sum, { container, capacity }) => sum + capacity * (cases.has(container) ? SHARE_OF_CASE : SHARE), 0);
  const taken = parts.map(pieceOf).reduce((sum, { litres, quantity }) => sum + litres * quantity, 0);
  return Math.max(0, room - taken);
}

export async function collectionOf(asked: Asked, catalogue: Catalogue): Promise<Collection> {
  const collection = await partsOfSets(asked.sets, catalogue);
  if (!asked.withUsual) return collection;
  const usual = usualParts(await catalogue.usual(), (place) => catalogue.partAt(place), litresLeft(asked, collection.parts));
  const parts = new Map(collection.parts.map((part) => [part.number, part]));
  for (const part of usual) {
    const own = parts.get(part.number);
    parts.set(part.number, own ? { ...own, quantity: own.quantity + part.quantity } : part);
  }
  return { ...collection, parts: [...parts.values()].sort(inOrder) };
}
