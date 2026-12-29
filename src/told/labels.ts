// What is written on a box and on a cell: its code, large, then the name of what is in it.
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
