// Where is this part? In the cells that hold it, or in those whose name says it.
import type { Container } from '../model/containers/containers.ts';
import { nameOfCell, unitName } from '../model/containers/names.ts';
import type { PartTotal } from '../model/parts/parts.ts';
import { plain, wordsOf } from '../model/parts/find.ts';
import { placeKey } from '../model/plan/held.ts';
import type { Plan } from '../model/plan/types.ts';
import { piecesIn } from '../model/project/moves.ts';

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
