// A label ready to be drawn: its title, its pictures and, for a box with cells, where each cell is. All sizes are in millimetres.
import type { Say } from '../i18n/words.ts';
import { unitName } from '../model/containers/names.ts';
import type { Mark } from '../model/containers/marks.ts';
import type { PlanSpot } from '../model/print/box-plan.ts';
import type { Area } from '../model/print/faces.ts';
import { type Fitted, type Strip, badgeWidth, fitted, stripIn } from '../model/print/fit.ts';
import { type Label, markOf } from '../model/print/labels.ts';
import type { FaceContent, LabelSettings } from '../model/print/settings.ts';
import { type Tile, tilesOf } from '../model/print/tiles.ts';
import { titleOf } from './labels.ts';

export interface Drawn {
  code: string;
  mark: Mark | undefined;
  tiles: Tile[];
  fit: Fitted;
}
export interface DrawnSpot extends Drawn, Area {
  key: number;
  left: number;
  top: number;
}
/** What says, at the bottom of a label, that other boxes are inside. */
export interface DrawnBoxes extends Strip {
  words: string;
  badges: { code: string; mark: Mark | undefined }[];
}
export interface DrawnLabel extends Drawn {
  spots: DrawnSpot[];
  boxes: DrawnBoxes | null;
}

/** The most of a label that the boxes inside take: under parts, and when there is nothing else. */
const [BOXES, BOXES_ALONE] = [0.3, 0.55];

/** The largest letters: those of a title over its parts, and those of a title that is alone. */
const [LETTERS, LETTERS_ALONE] = [12, 60];
const [SPOT_LETTERS, SPOT_LETTERS_ALONE] = [8, 9];
/** The part of a plan that the title of the box takes. */
const [HEAD, LEAST_HEAD, MOST_HEAD] = [0.08, 5, 14];

interface ToDraw {
  label: Pick<Label, 'container' | 'unit' | 'filled'>;
  tiles: Tile[];
  /** Whether the name is wanted there. */
  isNamed: boolean;
  /** Whether the code is wanted there. */
  isCoded: boolean;
  letters: [number, number];
}

function drawn(area: Area, { label, tiles, isNamed, isCoded, letters: [most, mostAlone] }: ToDraw, settings: LabelSettings): Drawn {
  const { code, name } = titleOf(label);
  const withBadge = isCoded && settings.withBadge;
  const mark = withBadge ? markOf(label) : undefined;
  // Without its badge, a box that has no name is told by its code.
  const said = isNamed ? (settings.withName && name) || (withBadge ? '' : code) : '';
  const shown = withBadge ? code : '';
  return {
    code: shown,
    mark,
    tiles,
    fit: fitted(area, {
      name: said, badge: withBadge ? badgeWidth(shown, !!mark?.symbol) : 0,
      numbers: tiles.map(({ number }) => number), withNumbers: settings.withNumbers, most, mostAlone,
    }),
  };
}

const tilesFor = (content: FaceContent, parts: Label['parts'], { withVariants }: LabelSettings): Tile[] =>
  (content === 'title' ? [] : tilesOf(parts, withVariants));

function drawnSpot(label: Label, spot: PlanSpot, unit: Area, top: number, settings: LabelSettings): DrawnSpot {
  const area = { width: unit.width * spot.span, height: unit.height };
  const { filled, column, row } = spot;
  return {
    ...area,
    key: filled.cell.cell,
    left: (column - 1) * unit.width,
    top: top + (row - 1) * unit.height,
    ...drawn(area, {
      label: { ...label, filled }, tiles: tilesFor(label.content, filled.parts, settings),
      isNamed: label.content !== 'pieces', isCoded: true, letters: [SPOT_LETTERS, SPOT_LETTERS_ALONE],
    }, settings),
  };
}

function drawnBoxes({ area, carried, parts }: Label, say: Say): DrawnBoxes | null {
  if (!carried.length) return null;
  const words = say(parts.length ? 'print.alsoHolds' : 'print.holds');
  const badges = carried.map((one) =>
    ({ code: one.container.unitCodes?.[one.unit] ?? unitName(one.container, one.unit), mark: markOf(one) }));
  const wide = badges.map(({ code, mark }) => badgeWidth(code, !!mark?.symbol));
  return { words, badges, ...stripIn(area, words, wide, parts.length ? BOXES : BOXES_ALONE) };
}

export function drawnLabel(label: Label, settings: LabelSettings, say: Say): DrawnLabel {
  const { content, plan } = label;
  const boxes = drawnBoxes(label, say);
  const area = { ...label.area, height: label.area.height - (boxes?.height ?? 0) };
  const isTitled = content !== 'pieces';
  const whole = { label, isNamed: isTitled, isCoded: isTitled };
  if (!plan) {
    const tiles = tilesFor(content, label.parts, settings);
    return { ...drawn(area, { ...whole, tiles, letters: [LETTERS, LETTERS_ALONE] }, settings), spots: [], boxes };
  }
  const head = Math.max(LEAST_HEAD, Math.min(MOST_HEAD, area.height * HEAD));
  const unit = { width: area.width / plan.columns, height: (area.height - head) / plan.rows };
  return {
    ...drawn({ width: area.width, height: head }, { ...whole, tiles: [], letters: [LETTERS, LETTERS] }, settings),
    spots: plan.spots.map((spot) => drawnSpot(label, spot, unit, head, settings)),
    boxes,
  };
}

/** What did not hold: numbers left out, or pictures that go over the edge. */
export function faultsOf({ fit, spots }: Pick<DrawnLabel, 'fit' | 'spots'>, { withNumbers }: LabelSettings): { isTooFull: boolean; lacksNumbers: boolean } {
  const grids = [fit, ...spots.map((spot) => spot.fit)].flatMap(({ grid }) => grid ?? []);
  return { isTooFull: grids.some((grid) => grid.isTooFull), lacksNumbers: withNumbers && grids.some((grid) => !grid.withNumbers) };
}
