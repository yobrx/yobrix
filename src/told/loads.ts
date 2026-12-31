// What to take for a model, box after box: what one opens once is one load, whichever of its cells the parts are in.
import type { Say } from '../i18n/words.ts';
import type { Container } from '../model/containers/containers.ts';
import type { Mark } from '../model/containers/marks.ts';
import type { Need } from '../model/picking/needs.ts';
import type { Homes } from '../model/plan/homes.ts';
import type { Cell } from '../model/plan/types.ts';
import { placeLabel, unitLabel } from './labels.ts';
import { stopsOf } from './stops.ts';

export interface Line {
  need: Need;
  cell: Cell | null;
  /** The code of its place, as one reads it on the label. */
  code: string;
  /** The codes of the other places that hold this part. */
  others: string[];
  /** The plan holds this part. Otherwise, it is with those like it. */
  isSure: boolean;
}
export interface Load {
  key: string;
  code: string;
  name: string;
  /** What one looks for on the shelf. */
  kind: string;
  mark?: Mark;
  /** Its cells have their own code, to say with each part. */
  isCase: boolean;
  lines: Line[];
}

export function codeAt(cell: Cell, containers: Container[]): string {
  const container = containers.find(({ id }) => id === cell.container);
  if (!container) return '';
  const { code, name } = placeLabel(container, cell, containers);
  return code || name;
}

export function loadsOf(needs: Need[], { homeOf, placesOf, isKnown }: Homes, containers: Container[], say: Say): Load[] {
  const loads = new Map<string, Load>();
  for (const stop of stopsOf(needs.map((need) => ({ need, parts: [need.number] })), homeOf, containers, say)) {
    const { cell } = stop;
    const container = cell && containers.find(({ id }) => id === cell.container);
    const isCase = !!container && container.cells > 1;
    const key = isCase ? `${container.id}#${cell.unit}` : stop.key;
    const unit = isCase ? unitLabel(container, cell.unit) : stop;
    const load = loads.get(key) ?? {
      key, code: unit.code || unit.name, name: container ? unit.name : say('pick.nowhere'), kind: stop.kind,
      mark: cell ? container?.marks?.[cell.unit] : undefined, isCase, lines: [],
    };
    loads.set(key, load);
    load.lines.push(...stop.entries.map(({ seen: { need } }) => ({
      need, cell, code: stop.code, isSure: isKnown(need.number),
      others: placesOf(need.number).slice(1).map((one) => codeAt(one, containers)),
    })));
  }
  return [...loads.values()];
}
