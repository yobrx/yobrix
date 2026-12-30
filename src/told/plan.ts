// A plan in words, line by line.
import type { Say } from '../i18n/words.ts';
import type { Container } from '../model/containers/containers.ts';
import { nameOfCell, unitName } from '../model/containers/names.ts';
import { overpacked } from '../model/containers/nesting.ts';
import { needsOf } from '../model/families/needs.ts';
import { partitionsToRemove } from '../model/families/report.ts';
import type { Collection, PartTotal } from '../model/parts/parts.ts';
import { itemsOf, unmeasured } from '../model/plan/items.ts';
import { cellsInOrder, placesOf } from '../model/plan/places.ts';
import type { Cell, Item, Piece, Plan } from '../model/plan/types.ts';
import type { Project } from '../model/project/project.ts';

const sumOf = (all: { quantity: number }[]): number => all.reduce((sum, { quantity }) => sum + quantity, 0);
const piecesOf = (items: Item[]): Piece[] => items.flatMap(({ pieces }) => pieces);

export const nameOfKind = (id: string, containers: Container[]): string => containers.find((one) => one.id === id)?.name ?? id;

export function nameOf(cell: Pick<Cell, 'container' | 'unit' | 'cell' | 'span'>, containers: Container[], say: Say): string {
  const container = containers.find(({ id }) => id === cell.container);
  if (!container) return cell.container;
  const [unit, name] = [unitName(container, cell.unit), nameOfCell(container, cell)];
  return name ? say('plan.cell', { unit, cell: name }) : unit;
}

/** What there is to do before one starts: partitions to take out, boxes to buy, boxes that do not go where they are packed. */
function toDo({ cells }: Plan, project: Project, parts: PartTotal[], say: Say): string[] {
  const { containers } = project;
  const partitions = partitionsToRemove(cells, containers).map((cell) => nameOf({ ...cell, span: 1 }, containers, say));
  const needs = needsOf(itemsOf(parts, project.grouping), project)
    .map(({ container, has, takes }) => say('plan.need', { takes, has, container: nameOfKind(container, containers) }));
  const tooFull = overpacked(containers).map(({ container, unit }) => nameOf({ container, unit, cell: 1, span: 1 }, containers, say));
  return [
    ...(partitions.length ? [say('plan.partitions', { cells: partitions.join(' ; ') })] : []),
    ...(needs.length ? [say('plan.needs', { needs: needs.join(', ') })] : []),
    ...(tooFull.length ? [say('plan.overpacked', { units: tooFull.join(', ') })] : []),
  ];
}

function missing({ unplaced, toBuy }: Plan, containers: Container[], say: Say): string[] {
  if (!unplaced.length) return [];
  const lines = [say('plan.unplaced', { pieces: sumOf(piecesOf(unplaced)), items: unplaced.map(({ label }) => label).join(', ') })];
  if (toBuy.length)
    lines.push(say('plan.buy', { choices: toBuy.map(({ container, count }) => `${count} × ${nameOfKind(container, containers)}`).join(', ') }));
  return lines;
}

/** Those that one reads, and a sign that there are more. */
const MOST_NAMED = 5;
const listed = (names: string[]): string => names.slice(0, MOST_NAMED).join(', ') + (names.length > MOST_NAMED ? '…' : '');

/** What the whole amounts to, and what there is to do, without what is in each cell. */
export function summaryTold(plan: Plan, project: Project, { parts, unknown }: Collection, say: Say): string[] {
  const without = unmeasured(parts);
  const places = placesOf(plan);
  const nowhere = without.filter(({ number }) => !places.has(number)).map(({ number, name }) => `${number} ${name}`);
  return [
    ...(unknown.length ? [say('plan.unknown', { sets: unknown.join(', ') })] : []),
    ...missing(plan, project.containers, say),
    ...toDo(plan, project, parts, say),
    ...(without.length ? [say('plan.unmeasured', { parts: without.length, pieces: sumOf(without) })] : []),
    ...(nowhere.length ? [say('plan.nowhere', { parts: listed(nowhere) })] : []),
  ];
}

/** `isGuess`: some are usual parts, that nobody counted. */
export const collectionTold = ({ parts }: Collection, { needed }: Plan, say: Say, isGuess = false): string =>
  say(isGuess ? 'plan.usual' : 'plan.sets', { pieces: sumOf(parts), parts: parts.length, litres: needed });

export function planTold(plan: Plan, project: Project, collection: Collection, say: Say): string[] {
  const { containers } = project;
  const full = cellsInOrder(plan).filter(({ items }) => items.length);
  return [
    collectionTold(collection, plan, say, project.withUsual),
    ...full.flatMap((cell) => [
      '',
      nameOf(cell, containers, say),
      `  ${say('plan.contents', { pieces: sumOf(piecesOf(cell.items)), share: Math.round(100 * cell.used / cell.capacity) })}`,
      `  ${cell.items.map(({ label }) => label).join(', ')}`,
    ]),
    '',
    say('plan.empty', { count: plan.cells.length - full.length }),
    ...summaryTold(plan, project, collection, say),
  ];
}

export const placesTold = (cells: Cell[], { containers }: Project, say: Say): string =>
  cells.map((cell) => nameOf(cell, containers, say)).join(' ; ');
