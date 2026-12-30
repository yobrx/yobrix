// Where is this part? In the cells that hold it, or in those whose name says it.
import type { Container } from '../model/containers/containers.ts';
import { nameOfCell, unitName } from '../model/containers/names.ts';
import type { Catalogue } from '../model/catalogue/catalogue.ts';
import type { PartTotal } from '../model/parts/parts.ts';
import { type OtherWords, findParts, plain, wordsOf } from '../model/parts/find.ts';
import { placeKey } from '../model/plan/held.ts';
import { pieceOf } from '../model/plan/items.ts';
import { likelyCell } from '../model/plan/kin.ts';
import type { Plan } from '../model/plan/types.ts';
import { piecesIn } from '../model/project/moves.ts';
import type { Found } from './finds.ts';
import type { Work } from './work.ts';

/** From how many letters on all the parts there are are looked through, and how many are shown. */
const LEAST = 3;
const MOST = 60;

/** The cells, by `placeKey`, that hold one of these parts, or whose name says it. */
export function findCells({ cells }: Pick<Plan, 'cells'>, parts: PartTotal[], containers: Container[], said: string): Set<string> {
  const words = wordsOf(said);
  const numbers = new Set(parts.map(({ number }) => number));
  const byId = new Map(containers.map((one) => [one.id, one]));
  return new Set(cells.filter((cell) => {
    if (piecesIn(cell).some(({ part }) => numbers.has(part))) return true;
    const own = byId.get(cell.container);
    const name = own ? plain(`${unitName(own, cell.unit)} ${nameOfCell(own, cell)}`) : '';
    return words.every((word) => name.includes(word));
  }).map(placeKey));
}

/** What is found of the parts one has; when there is none, and one has others than those of the sets, of all the parts there are. */
export function foundOf(
  { project, plan, collection }: Pick<Work, 'project' | 'plan' | 'collection'>, catalogue: Catalogue, said: string, others: OtherWords,
): Found {
  const own = findParts(collection.parts, said, others);
  const found = { parts: own, cells: findCells(plan, own, project.containers, said) };
  if (own.length || found.cells.size || !project.withUsual || plain(said).length < LEAST) return found;
  const parts = findParts(catalogue.parts(), said, others).slice(0, MOST)
    .map((part): PartTotal => ({ ...part, quantity: 0, colours: new Map() }));
  const likely = new Map(parts.map((part) => {
    const cell = likelyCell(plan.cells, project, part.category, pieceOf(part));
    return [part.number, cell ? [cell] : []];
  }));
  return { ...found, parts, likely };
}
