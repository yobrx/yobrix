// What a tool works on: the project with its parts and its plan, and how its boxes are named to an assistant.
import type { Catalogue } from '../model/catalogue/catalogue.ts';
import type { Container } from '../model/containers/containers.ts';
import { partitionsToRemove } from '../model/families/report.ts';
import { needsOf } from '../model/families/needs.ts';
import type { Collection } from '../model/parts/parts.ts';
import { type CellPlace, placeKey } from '../model/plan/held.ts';
import { itemsOf, unmeasured } from '../model/plan/items.ts';
import { isUnsized } from '../model/plan/kin.ts';
import { cellsInOrder, placesOf } from '../model/plan/places.ts';
import { makePlan } from '../model/plan/plan.ts';
import type { Cell, Plan } from '../model/plan/types.ts';
import { cellAt, piecesIn } from '../model/project/moves.ts';
import { collectionOf } from '../model/project/collection.ts';
import type { Project } from '../model/project/project.ts';
import { cellLabel, unitLabel } from '../told/labels.ts';

export interface Scene {
  project: Project;
  catalogue: Catalogue;
  collection: Collection;
  plan: Plan;
}

/** What was asked cannot be done, and why: it is said to the assistant. */
export class Impossible extends Error {}

export async function sceneOf(project: Project, catalogue: Catalogue): Promise<Scene> {
  const collection = await collectionOf(project, catalogue);
  return { project, catalogue, collection, plan: makePlan(itemsOf(collection.parts, project.grouping), project) };
}

export function boxOf({ containers }: Project, id: string): Container {
  const own = containers.find((one) => one.id === id);
  if (!own) throw new Impossible(`There is no box "${id}". Those there are: ${containers.map((one) => one.id).join(', ') || 'none'}`);
  return own;
}

/** `crate#2` is the second unit of the box `crate`, `crate#2.5` its fifth cell. */
export function placeIn(project: Project, at: string): { box: Container; unit: number; cell?: number } {
  const [, id = '', unit, cell] = /^(.+)#(\d+)(?:\.(\d+))?$/.exec(at) ?? [];
  if (!unit) throw new Impossible(`"${at}" is not a place: write it as crate#2 or crate#2.5`);
  const box = boxOf(project, id);
  if (Number(unit) < 1 || Number(unit) > box.count) throw new Impossible(`"${id}" has units 1 to ${box.count}`);
  if (cell !== undefined && (Number(cell) < 1 || Number(cell) > box.cells)) throw new Impossible(`"${id}" has cells 1 to ${box.cells}`);
  return { box, unit: Number(unit), ...(cell !== undefined && { cell: Number(cell) }) };
}

/** A cell that the plan uses; a box without cells is its own. */
export function cellIn({ project, plan }: Scene, at: string): CellPlace {
  const { box, unit, cell = 1 } = placeIn(project, at);
  const place = { container: box.id, unit, cell };
  if (!cellAt(plan, place)) throw new Impossible(`"${at}" is put aside, or is one with the cell before it`);
  return place;
}

export function cellSaid({ project: { containers } }: Pick<Scene, 'project'>, cell: Cell) {
  const container = containers.find(({ id }) => id === cell.container);
  const { code, name } = container ? cellLabel(container, cell) : { code: '', name: '' };
  return { at: placeKey(cell), ...(code && { code }), ...(name && { name }), ...(cell.span > 1 && { cellsMadeOne: cell.span }) };
}

export const partsSaid = (cell: Cell) => piecesIn(cell).map((piece) =>
  ({ number: piece.part, name: piece.name, quantity: piece.quantity, ...(isUnsized(piece) && { sizeIsNotKnown: true }) }));

/** Litres, or a share, as one says them. */
export const rounded = (value: number): number => Math.round(value * 100) / 100;

/** How the whole goes, and what is missing. */
export function summaryOf({ project, collection, plan }: Scene) {
  const { cells, unplaced, toBuy } = plan;
  const count = (all: { quantity: number }[]) => all.reduce((sum, { quantity }) => sum + quantity, 0);
  const full = cells.filter(({ items }) => items.length);
  const without = unmeasured(collection.parts);
  const places = placesOf(plan);
  return {
    ...(project.withUsual && { quantitiesAreAGuess: true }),
    pieces: count(collection.parts), parts: collection.parts.length, litres: rounded(plan.needed), litresOfRoom: rounded(plan.capacity),
    cellsUsed: full.length, cellsEmpty: cells.length - full.length,
    withoutRoom: { pieces: count(unplaced.flatMap(({ pieces }) => pieces)), what: unplaced.map(({ label }) => label) },
    toBuyOneOrTheOther: toBuy.map(({ container, count: units }) => ({ box: container, count: units })),
    toMixNothing: needsOf(itemsOf(collection.parts, project.grouping), project)
      .map(({ container, has, takes }) => ({ box: container, has, takes })),
    partitionsToTakeOutAfter: partitionsToRemove(cells, project.containers).map(placeKey),
    withoutKnownSize: {
      parts: without.length, pieces: count(without),
      inNoCell: without.filter(({ number }) => !places.has(number)).map(({ number }) => number),
    },
    unknownSets: collection.unknown,
  };
}

/** How many of each part each cell has. */
const contentOf = (plan: Plan): Map<string, string> => new Map(plan.cells.map((cell) =>
  [placeKey(cell), piecesIn(cell).map(({ part, quantity }) => `${part}×${quantity}`).sort().join(' ')]));

/** The cells that no longer hold the same after a change, as they are now. */
export function changesBetween(before: Scene, after: Scene): Cell[] {
  const were = contentOf(before.plan);
  const are = contentOf(after.plan);
  return cellsInOrder(after.plan).filter((cell) => (were.get(placeKey(cell)) ?? '') !== are.get(placeKey(cell)));
}

/** How many of each part each box has, whichever of its cells they are in. */
function unitsOf({ cells }: Plan): Map<string, Map<string, number>> {
  const units = new Map<string, Map<string, number>>();
  for (const cell of cells) {
    const key = `${cell.container}#${cell.unit}`;
    const own = units.get(key) ?? new Map<string, number>();
    for (const { part, quantity } of piecesIn(cell)) own.set(part, (own.get(part) ?? 0) + quantity);
    units.set(key, own);
  }
  return units;
}

/** The boxes where a change brings pieces, and how many: what someone has to open. */
export function receivingBetween(before: Scene, after: Scene) {
  const were = unitsOf(before.plan);
  return [...unitsOf(after.plan)].map(([at, parts]) => {
    const { box, unit } = placeIn(after.project, at);
    const pieces = [...parts].reduce((sum, [part, quantity]) => sum + Math.max(0, quantity - (were.get(at)?.get(part) ?? 0)), 0);
    return { at, name: unitLabel(box, unit).name, pieces };
  }).filter(({ pieces }) => pieces);
}
