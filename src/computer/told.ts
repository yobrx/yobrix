// A plan in words, line by line, for a terminal.
import type { Say } from '../i18n/words.ts';
import type { Container } from '../model/containers/containers.ts';
import type { Collection } from '../model/parts/parts.ts';
import { unmeasured } from '../model/plan/items.ts';
import { cellsInOrder } from '../model/plan/places.ts';
import type { Cell, Item, Piece, Plan } from '../model/plan/types.ts';
import { type Project, cellName, unitName } from '../model/project/project.ts';

const sumOf = (all: { quantity: number }[]): number => all.reduce((sum, { quantity }) => sum + quantity, 0);
const piecesOf = (items: Item[]): Piece[] => items.flatMap(({ pieces }) => pieces);

function nameOf(cell: Cell, containers: Container[], say: Say): string {
  const container = containers.find(({ id }) => id === cell.container);
  if (!container) return cell.container;
  const [unit, name] = [unitName(container, cell.unit), cellName(container, cell.unit, cell.cell)];
  return name ? say('plan.cell', { unit, cell: name }) : unit;
}

function missing({ unplaced, toBuy }: Plan, containers: Container[], say: Say): string[] {
  if (!unplaced.length) return [];
  const nameOfKind = (id: string) => containers.find((one) => one.id === id)?.name ?? id;
  const lines = [say('plan.unplaced', { pieces: sumOf(piecesOf(unplaced)), items: unplaced.map(({ label }) => label).join(', ') })];
  if (toBuy.length)
    lines.push(say('plan.buy', { choices: toBuy.map(({ container, count }) => `${count} × ${nameOfKind(container)}`).join(', ') }));
  return lines;
}

export function planTold(plan: Plan, { containers }: Project, { parts, unknown }: Collection, say: Say): string[] {
  const full = cellsInOrder(plan).filter(({ items }) => items.length);
  const without = unmeasured(parts);
  return [
    say('plan.sets', { pieces: sumOf(parts), parts: parts.length, litres: plan.needed }),
    ...(unknown.length ? [say('plan.unknown', { sets: unknown.join(', ') })] : []),
    ...full.flatMap((cell) => [
      '',
      nameOf(cell, containers, say),
      `  ${say('plan.contents', { pieces: sumOf(piecesOf(cell.items)), share: Math.round(100 * cell.used / cell.capacity) })}`,
      `  ${cell.items.map(({ label }) => label).join(', ')}`,
    ]),
    '',
    say('plan.empty', { count: plan.cells.length - full.length }),
    ...missing(plan, containers, say),
    ...(without.length ? [say('plan.unmeasured', { parts: without.length, pieces: sumOf(without) })] : []),
  ];
}

export const placesTold = (cells: Cell[], { containers }: Project, say: Say): string =>
  cells.map((cell) => nameOf(cell, containers, say)).join(' ; ');
