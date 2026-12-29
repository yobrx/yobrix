// The labels of a project, on their sheets: which faces, how large, and what is on each of them.
import type { Container } from '../containers/containers.ts';
import type { Mark } from '../containers/marks.ts';
import { cellsInOrder } from '../plan/places.ts';
import type { Plan } from '../plan/types.ts';
import { type BoxPlan, boxPlanOf, halvesOf } from './box-plan.ts';
import type { Filled, Placed } from './contents.ts';
import { type Area, FACES, type Face, areaOf, isOfCells } from './faces.ts';
import { type Sheet, holdsIn, packed } from './pack.ts';
import { type FaceContent, type LabelSettings, PAPERS, facesOf } from './settings.ts';

/** Under a label, out of what is cut: where it goes. */
export const NOTE = 5;

export interface Label {
  container: Container;
  unit: number;
  face: Face;
  content: FaceContent;
  /** Without what is written under it. */
  area: Area;
  /** The cell it is for; null when it is for the whole box. */
  filled: Filled | null;
  parts: Placed[];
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
function labelsOfUnit(container: Container, unit: number, cells: Filled[], settings: LabelSettings): Label[] {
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
    return [{ container, unit, face, content, area, filled, parts, plan: own, half: 0, isNoted, isTurned: false }];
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

/** The labels in the order in which they are printed: kind of box after kind of box, and the same faces together, to waste less paper. */
function labelsOf(plan: Plan, filled: Filled[], containers: Container[], settings: LabelSettings): Label[] {
  const byCell = new Map(filled.map((one) => [one.cell, one]));
  const cells = cellsInOrder(plan).map((cell) => shownIn(byCell.get(cell) ?? { cell, parts: [] }, settings));
  return containers.flatMap((container) => {
    const own = cells.filter(({ cell, parts }) => cell.container === container.id && (settings.withEmpty || parts.length));
    return [...Map.groupBy(own, ({ cell }) => cell.unit)]
      .flatMap(([unit, ofUnit]) => labelsOfUnit(container, unit, ofUnit, settings))
      .sort((a, b) => FACES.indexOf(a.face) - FACES.indexOf(b.face));
  });
}

export interface LabelSheet extends Sheet<Label> {
  /** Of the sheet, in millimetres. */
  size: Area;
  margin: number;
}

const sheetOf = (label: Label): LabelSheet => ({ laid: [{ label, x: 0, y: 0 }], isTooLarge: false, size: placeOf(label), margin: 0 });

export function labelSheets(plan: Plan, filled: Filled[], containers: Container[], settings: LabelSettings): LabelSheet[] {
  const labels = labelsOf(plan, filled, containers, settings);
  if (settings.onePerPage) return labels.map(sheetOf);
  const { margin } = settings;
  const paper = PAPERS[settings.paper];
  const room = { width: paper.width - 2 * margin, height: paper.height - 2 * margin };
  const ready = labels.flatMap((label) => cutIfNeeded(label, room)).map((label) => asItHolds(label, room));
  return packed(ready, placeOf, room).map((sheet) =>
    (sheet.isTooLarge ? { ...sheetOf(sheet.laid[0].label), isTooLarge: true } : { ...sheet, size: paper, margin }));
}
