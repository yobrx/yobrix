// One small label for each box, all of the same size on one sheet: what to stick first, to know which box is which.
import { type Container, cellKey } from '../containers/containers.ts';
import { unitKey } from '../containers/nesting.ts';
import { compareNumbers } from '../order.ts';
import type { Filled } from './contents.ts';
import { type Unit, carriedBoxes } from './labels.ts';

export interface BoxLabel extends Unit {
  /** The cell it is for; null when it is for the whole box. */
  filled: Filled | null;
}

/** By the codes written on them, those without one last. */
function sorted(labels: BoxLabel[], codeOf: (label: BoxLabel) => string | undefined): BoxLabel[] {
  const told = labels.map((label) => ({ label, code: codeOf(label) ?? '' }));
  return told.sort((a, b) => Number(!a.code) - Number(!b.code) || compareNumbers(a.code, b.code)).map(({ label }) => label);
}

/** The boxes that hold something, other boxes included, then their cells when they are wanted. */
export function boxLabels(filled: Filled[], containers: Container[], withCells: boolean): BoxLabel[] {
  const full = filled.filter(({ parts }) => parts.length);
  const used = new Set([...full.map(({ cell }) => unitKey(cell)), ...carriedBoxes(containers).keys()]);
  const units = containers
    .flatMap((container) => Array.from({ length: container.count }, (_, i): BoxLabel => ({ container, unit: i + 1, filled: null })))
    .filter(({ container, unit }) => used.has(unitKey({ container: container.id, unit })));
  const boxes = sorted(units, ({ container, unit }) => container.unitCodes?.[unit]);
  if (!withCells) return boxes;
  const cells = boxes.filter(({ container }) => container.cells > 1).flatMap(({ container, unit }) => sorted(
    full.filter(({ cell }) => cell.container === container.id && cell.unit === unit).sort((a, b) => a.cell.cell - b.cell.cell)
      .map((one) => ({ container, unit, filled: one })),
    (label) => container.cellCodes?.[cellKey(unit, label.filled?.cell.cell ?? 1)],
  ));
  return [...boxes, ...cells];
}
