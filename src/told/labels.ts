// What is written on a box and on a cell: its code, large, then the name of what is in it.
import type { Say } from '../i18n/words.ts';
import type { Label as PaperLabel } from '../model/print/labels.ts';
import { type Container, cellKey } from '../model/containers/containers.ts';
import { nameOfCell, unitName } from '../model/containers/names.ts';
import type { Cell } from '../model/plan/types.ts';
import { nameWithoutCode } from '../model/project/moves.ts';

export interface Label {
  code: string;
  /** Empty when nothing was given. */
  name: string;
}

export function unitLabel(container: Container, unit: number): Label {
  const code = container.unitCodes?.[unit];
  const name = nameWithoutCode(unitName(container, unit), code);
  return code ? { code, name } : { code: container.count > 1 ? String(unit) : '', name: container.unitNames?.[unit] ?? container.name };
}

export function cellLabel(container: Container, cell: Pick<Cell, 'unit' | 'cell' | 'span'>): Label {
  if (container.cells === 1) return { code: '', name: '' };
  const code = container.cellCodes?.[cellKey(cell.unit, cell.cell)];
  const isNamed = Array.from({ length: cell.span }, (_, i) => cellKey(cell.unit, cell.cell + i)).some((key) => container.cellNames?.[key]);
  return { code: code ?? String(cell.cell), name: isNamed ? nameWithoutCode(nameOfCell(container, cell), code) : '' };
}

/** What tells a place from any other in the whole project: "A1", or "2.3" when nobody gave it a code. */
export function codeOf(container: Container, unit: number, cell: Pick<Cell, 'unit' | 'cell' | 'span'> | null): string {
  const own = unitLabel(container, unit).code;
  if (!cell || container.cells === 1) return own;
  const { code } = cellLabel(container, cell);
  return container.cellCodes?.[cellKey(unit, cell.cell)] || !own ? code : `${own}.${code}`;
}

/** What one looks for on the shelf: "Box 2 L". A box without sides that hold is a bag. */
export function sortTold({ cells, inside, litres }: Container, say: Say): string {
  if (cells > 1) return say('find.case');
  return say(inside ? 'find.box' : 'find.bag', { litres });
}

/** Where to put one's hand: the code, what it is called, and the code of the larger box it is carried in. */
export function placeLabel(container: Container, cell: Pick<Cell, 'unit' | 'cell' | 'span'>, containers: Container[]): Label & { inside: string } {
  const carrier = container.packedIn?.[cell.unit];
  const host = containers.find(({ id }) => id === carrier?.container);
  const inside = host && carrier ? unitLabel(host, carrier.unit) : null;
  return {
    code: codeOf(container, cell.unit, cell), name: cellLabel(container, cell).name || unitLabel(container, cell.unit).name,
    inside: inside ? inside.code || inside.name : '',
  };
}

/** The title of a label on paper. */
export function titleOf({ container, unit, filled }: Pick<PaperLabel, 'container' | 'unit' | 'filled'>): Label {
  const cell = filled?.cell ?? null;
  const { name } = cell && container.cells > 1 ? cellLabel(container, cell) : unitLabel(container, unit);
  return { code: codeOf(container, unit, cell), name };
}
