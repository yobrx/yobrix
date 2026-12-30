// The lists to print: every part by its number, the same for each set, and what is in each cell.
import type { Catalogue } from '../catalogue/catalogue.ts';
import type { SetInfo } from '../catalogue/types.ts';
import { setNumber } from '../catalogue/catalogue.ts';
import { type Container, cellKey } from '../containers/containers.ts';
import { compareNumbers } from '../order.ts';
import { type Collection, type OwnedSet, partsOfSets } from '../parts/parts.ts';
import { collectionOf } from '../project/collection.ts';
import { cellsInOrder } from '../plan/places.ts';
import type { Cell, Plan } from '../plan/types.ts';
import type { Project } from '../project/project.ts';
import { type Contents, type Filled, type Placed, contentsOf } from './contents.ts';

export interface ListLine extends Pick<Placed, 'part' | 'name' | 'now' | 'all'> {
  /** Empty when nothing says where it goes. */
  places: Cell[];
}

/** Every part, by its number, with all its places. */
export function listByNumber({ filled, apart }: Contents, plan: Plan): ListLine[] {
  const byCell = new Map(filled.map((one) => [one.cell, one]));
  const lines = new Map<string, ListLine>();
  const add = ({ part, name, now, all }: Placed, places: Cell[]) => {
    const line = lines.get(part) ?? { part, name, now: 0, all: 0, places: [] };
    lines.set(part, { ...line, now: line.now + now, all: line.all + all, places: [...line.places, ...places] });
  };
  for (const cell of cellsInOrder(plan)) for (const one of byCell.get(cell)?.parts ?? []) add(one, [cell]);
  for (const one of apart) add(one, []);
  return [...lines.values()].sort((a, b) => compareNumbers(a.part, b.part));
}

/** All that the labels and the lists are made of: what there is to sort now, and once the sets that stay built are taken apart too. */
export async function readLines(
  { project, plan, collection }: { project: Project; plan: Plan; collection: Collection }, catalogue: Catalogue,
): Promise<{ contents: Contents; lines: ListLine[] }> {
  const { parts } = await collectionOf({ ...project, sets: project.sets.map((set) => ({ ...set, isBuilt: false })) }, catalogue);
  const contents = contentsOf(plan, project, collection.parts, parts);
  return { contents, lines: listByNumber(contents, plan) };
}

/** Compares two cells by the code that is written on them, as one looks for them: 1, 2, 10, A1. Those without one come last. */
export function byCode(containers: Container[]): (a: Cell, b: Cell) => number {
  const known = new Map(containers.map((one) => [one.id, one]));
  const codeOf = ({ container, unit, cell }: Cell): string => {
    const { cellCodes, unitCodes } = known.get(container) ?? {};
    return cellCodes?.[cellKey(unit, cell)] || unitCodes?.[unit] || '';
  };
  return (a, b) => {
    const [one, other] = [codeOf(a), codeOf(b)];
    return Number(!one) - Number(!other) || compareNumbers(one, other);
  };
}

/** What is in each cell, the most numerous first; the empty ones are left out. */
export function listByPlace({ filled }: Contents, plan: Plan, containers: Container[] = []): Filled[] {
  const byCell = new Map(filled.map((one) => [one.cell, one]));
  return cellsInOrder(plan).sort(byCode(containers)).flatMap((cell) => {
    const parts = byCell.get(cell)?.parts ?? [];
    const sorted = [...parts].sort((a, b) => b.now - a.now || b.all - a.all || compareNumbers(a.part, b.part));
    return parts.length ? [{ cell, parts: sorted }] : [];
  });
}

export interface SetList {
  set: OwnedSet;
  info: SetInfo | null;
  /** `now` and `all` are the same: what the copies of this set hold. */
  lines: ListLine[];
}

/** The parts of each set, with where they go. The sheets of stickers go nowhere: they are left out, as everywhere. */
export async function listBySet(sets: OwnedSet[], lines: ListLine[], catalogue: Catalogue): Promise<SetList[]> {
  const known = new Map(lines.map((line) => [line.part, line]));
  const sorted = [...sets].sort((a, b) => compareNumbers(a.number, b.number));
  return Promise.all(sorted.map(async (set) => {
    const { parts } = await partsOfSets([{ ...set, isBuilt: false }], catalogue);
    const own = parts.flatMap(({ number, name, quantity }): ListLine[] => {
      const line = known.get(number);
      return line ? [{ part: number, name, now: quantity, all: quantity, places: line.places }] : [];
    });
    return { set, info: catalogue.set(setNumber(set.number)), lines: own.sort((a, b) => compareNumbers(a.part, b.part)) };
  }));
}
