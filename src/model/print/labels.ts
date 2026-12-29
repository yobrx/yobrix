// The labels of a project, on their sheets: which faces, how large, and what is on each of them.
import type { Container } from '../containers/containers.ts';
import type { Mark } from '../containers/marks.ts';
import { carriedIn, unitKey } from '../containers/nesting.ts';
import { compareNumbers } from '../order.ts';
import { cellsInOrder } from '../plan/places.ts';
import type { Plan } from '../plan/types.ts';
import { type BoxPlan, boxPlanOf, halvesOf } from './box-plan.ts';
import type { Filled, Placed } from './contents.ts';
import { type Area, FACES, type Face, areaOf, isOfCells } from './faces.ts';
import { type Sheet, holdsIn, packed } from './pack.ts';
import { type FaceContent, type LabelSettings, PAPERS, facesOf } from './settings.ts';

/** Under a label, out of what is cut: where it goes. */
export const NOTE = 5;

/** A box, one of its kind. */
export interface Unit {
  container: Container;
  unit: number;
}

export interface Label extends Unit {
  face: Face;
  content: FaceContent;
  /** Without what is written under it. */
  area: Area;
  /** The cell it is for; null when it is for the whole box. */
  filled: Filled | null;
  parts: Placed[];
  /** The boxes packed in this one, by their codes. */
  carried: Unit[];
  /** Instead of all the parts together. */
  plan: BoxPlan | null;
  /** Half of a plan too large for the paper: the first or the second; 0 when it is whole. */
  half: 0 | 1 | 2;
  /** Whether one says under it where it goes. */
  isNoted: boolean;
  /** Laid on its side: it only holds so. */
  isTurned: boolean;
}

export const markOf = ({ container, unit }: Pick<Label, 'container' | 'unit'>): Mark | undefined => container.marks?.[unit];

/** What it takes on the paper. */
export function placeOf({ area, isNoted, isTurned }: Pick<Label, 'area' | 'isNoted' | 'isTurned'>): Area {
  const height = area.height + (isNoted ? NOTE : 0);
  return isTurned ? { width: height, height: area.width } : { width: area.width, height };
}

/** The labels of a box: those of its own faces, then those of its cells. */
function labelsOfUnit({ container, unit, cells, carried }: Unit & { cells: Filled[]; carried: Unit[] }, settings: LabelSettings): Label[] {
  const faces = facesOf(settings, container.id);
  const chosen = FACES.filter((face) => faces[face]);
  // The floor alone needs no word of where it goes, and keeps its size: a sheet for a bag stays a sheet.
  const isNoted = chosen.some((face) => face !== 'floor' && areaOf(face, container, 1, settings.play));
  const plan = settings.withPlan ? boxPlanOf(container, cells) : null;
  const make = (face: Face, filled: Filled | null): Label[] => {
    const [area, content] = [areaOf(face, container, filled?.cell.span ?? 1, settings.play), faces[face]];
    if (!area || !content) return [];
    const parts = filled?.parts ?? cells.flatMap((one) => one.parts);
    const own = face === 'top' || face === 'lid' ? plan : null;
    return [{ container, unit, face, content, area, filled, parts, carried, plan: own, half: 0, isNoted, isTurned: false }];
  };
  return [
    ...chosen.filter((face) => !isOfCells(face)).flatMap((face) => make(face, null)),
    ...cells.flatMap((filled) => chosen.filter(isOfCells).flatMap((face) => make(face, filled))),
  ];
}

const turned = (label: Label): Label => ({ ...label, isTurned: true });
/** Long and low, it often holds only on its side. The floor always lies the same way. */
const asItHolds = (label: Label, room: Area): Label =>
  (label.face !== 'floor' && !holdsIn(placeOf(label), room) && holdsIn(placeOf(turned(label)), room) ? turned(label) : label);

/** A plan larger than the paper is printed in two halves, if they hold. */
function cutIfNeeded(label: Label, room: Area): Label[] {
  const isRight = (one: Label) => holdsIn(placeOf(one), room) || holdsIn(placeOf(turned(one)), room);
  const halves = label.plan && !isRight(label) ? halvesOf(label.plan) : null;
  if (!label.plan || !halves) return [label];
  const { columns } = label.plan;
  const cut = halves.map((plan, i): Label =>
    ({ ...label, plan, half: i ? 2 : 1, area: { ...label.area, width: label.area.width * plan.columns / columns } }));
  return cut.every(isRight) ? cut : [label];
}

/** What is chosen of the parts: with those of the sets that stay built, or without. */
const shownIn = (filled: Filled, { withBuilt }: LabelSettings): Filled =>
  (withBuilt ? filled : { ...filled, parts: filled.parts.filter(({ now }) => now > 0) });

/** What each box carries. A box that holds nothing else has its labels too: it is one to look in. */
export function carriedBoxes(containers: Container[]): Map<string, Unit[]> {
  const known = new Map(containers.map((one) => [one.id, one]));
  const codeOf = ({ container, unit }: Unit): string => container.unitCodes?.[unit] ?? '';
  return new Map([...carriedIn(containers)].map(([key, units]) => [key, units
    .flatMap(({ container, unit }): Unit[] => { const own = known.get(container); return own ? [{ container: own, unit }] : []; })
    .sort((a, b) => compareNumbers(codeOf(a), codeOf(b)))]));
}

export const nothingIn = ({ id, inside }: Container, unit: number): Filled =>
  ({ cell: { container: id, unit, cell: 1, span: 1, capacity: 0, inside, used: 0, items: [] }, parts: [] });

/** The labels in the order in which they are printed: kind of box after kind of box, and the same faces together, to waste less paper. */
function labelsOf(plan: Plan, filled: Filled[], containers: Container[], settings: LabelSettings): Label[] {
  const byCell = new Map(filled.map((one) => [one.cell, one]));
  const cells = cellsInOrder(plan).map((cell) => shownIn(byCell.get(cell) ?? { cell, parts: [] }, settings));
  const carried = settings.withBoxes ? carriedBoxes(containers) : new Map<string, Unit[]>();
  return containers.flatMap((container) => {
    const own = cells.filter(({ cell, parts }) => cell.container === container.id && (settings.withEmpty || parts.length));
    const byUnit = Map.groupBy(own, ({ cell }) => cell.unit);
    return Array.from({ length: container.count }, (_, i) => i + 1).flatMap((unit) => {
      const boxes = carried.get(unitKey({ container: container.id, unit })) ?? [];
      const ofUnit = byUnit.get(unit) ?? (boxes.length ? [nothingIn(container, unit)] : []);
      return ofUnit.length ? labelsOfUnit({ container, unit, cells: ofUnit, carried: boxes }, settings) : [];
    })
      .sort((a, b) => FACES.indexOf(a.face) - FACES.indexOf(b.face));
  });
}

export interface LabelSheet extends Sheet<Label> {
  /** Of the sheet, in millimetres. */
  size: Area;
  margin: number;
}

const sheetOf = (label: Label): LabelSheet => ({ laid: [{ label, x: 0, y: 0 }], isTooLarge: false, size: placeOf(label), margin: 0 });

/** `only`: one kind of box, when the others are not wanted. */
export function labelSheets(
  plan: Plan, filled: Filled[], containers: Container[], settings: LabelSettings, only: string | null = null,
): LabelSheet[] {
  const labels = labelsOf(plan, filled, containers, settings).filter(({ container }) => !only || container.id === only);
  if (settings.onePerPage) return labels.map(sheetOf);
  const { margin } = settings;
  const paper = PAPERS[settings.paper];
  const room = { width: paper.width - 2 * margin, height: paper.height - 2 * margin };
  const ready = labels.flatMap((label) => cutIfNeeded(label, room)).map((label) => asItHolds(label, room));
  return packed(ready, placeOf, room).map((sheet) =>
    (sheet.isTooLarge ? { ...sheetOf(sheet.laid[0].label), isTooLarge: true } : { ...sheet, size: paper, margin }));
}
