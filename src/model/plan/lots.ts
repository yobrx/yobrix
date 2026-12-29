// The lots: a part and its variants, that go together in one cell whenever one can hold them. Whether they fit, and how they are put in.
import type { Size } from '../containers/containers.ts';
import type { Cell, Item, Piece } from './types.ts';

/** Two sums of the same litres are not always equal to the last digit. */
export const EPSILON = 1e-9;
const TOLERANCE = 0.01;

const sorted = ({ length, width, height }: Size): number[] => [length, width, height].sort((a, b) => b - a);

/** A piece goes in when its three measures, turned at best, are within those of the cell. What is not known limits nothing. */
export function fits(piece: Pick<Piece, 'size'>, inside: Size | null): boolean {
  if (!inside || !piece.size) return true;
  const room = sorted(inside);
  return sorted(piece.size).every((measure, i) => measure <= room[i] + TOLERANCE);
}

interface Member {
  piece: Piece;
  /** How many are still to be placed. */
  left: number;
}

export interface Lot {
  label: string;
  category: string;
  base: string;
  members: Member[];
  /** Some cell of the plan can hold it whole: it must then be in one only. */
  whole: boolean;
}

export const litresOf = (pieces: Piece[]): number => pieces.reduce((sum, { litres, quantity }) => sum + litres * quantity, 0);
export const litresLeft = (lot: Lot): number => lot.members.reduce((sum, { piece, left }) => sum + piece.litres * left, 0);
export const hasLeft = (lot: Lot): boolean => lot.members.some(({ left }) => left > 0);
export const lotFits = (lot: Lot, inside: Size | null): boolean => lot.members.every(({ piece }) => fits(piece, inside));
export const freeIn = (cell: Cell): number => cell.capacity - cell.used;

/** Whether an empty cell could take these pieces, all of them. */
export const holds = (pieces: Piece[], cell: Cell): boolean =>
  pieces.every((piece) => fits(piece, cell.inside)) && litresOf(pieces) <= cell.capacity + EPSILON;

/** The items from the largest to the smallest, and the pieces of each one likewise. `universe`: every cell of the plan. */
export function lotsOf(items: Item[], universe: Cell[]): Lot[] {
  const lots = new Map<string, Lot>();
  for (const { label, category, pieces } of [...items].sort((a, b) => b.litres - a.litres))
    for (const piece of [...pieces].sort((a, b) => b.litres * b.quantity - a.litres * a.quantity)) {
      const member = { piece, left: piece.quantity };
      const known = lots.get(piece.base);
      if (known) known.members.push(member);
      else lots.set(piece.base, { label, category, base: piece.base, members: [member], whole: false });
    }
  const all = [...lots.values()];
  for (const lot of all) {
    const pieces = lot.members.map(({ piece }) => piece);
    lot.whole = universe.some((cell) => holds(pieces, cell));
  }
  return all;
}

/** Puts `count` of one part of a lot in a cell, whatever the room. */
export function putPart(cell: Cell, lot: Lot, member: Member, count: number): void {
  if (count <= 0) return;
  const litres = count * member.piece.litres;
  let item = cell.items.find(({ label }) => label === lot.label);
  if (!item) {
    item = { label: lot.label, category: lot.category, litres: 0, pieces: [] };
    cell.items.push(item);
  }
  item.litres += litres;
  cell.used += litres;
  const same = item.pieces.find(({ part }) => part === member.piece.part);
  if (same) same.quantity += count;
  else item.pieces.push({ ...member.piece, quantity: count });
  member.left -= count;
}

/** Puts all that is left of a lot in a cell. */
export function putAll(cell: Cell, lot: Lot): void {
  for (const member of lot.members) putPart(cell, lot, member, member.left);
}

/** Puts of a lot what holds in `room` litres, by whole pieces, and gives the litres that were put. */
export function putUpTo(cell: Cell, lot: Lot, room: number): number {
  let done = 0;
  for (const member of lot.members) {
    const { litres } = member.piece;
    const count = litres > 0 ? Math.min(member.left, Math.floor((room - done + EPSILON) / litres)) : member.left;
    if (count <= 0) continue;
    putPart(cell, lot, member, count);
    done += count * litres;
  }
  return done;
}

/** What has no place, item by item, and whether it is the size or the room that is missing. `universe`: every cell where it could have gone. */
export function leftOver(lots: Lot[], universe: Cell[] = []): Item[] {
  const items = new Map<string, Item>();
  for (const lot of lots.filter(hasLeft)) {
    const item = items.get(lot.label) ?? { label: lot.label, category: lot.category, litres: 0, pieces: [] };
    for (const { piece, left } of lot.members) {
      if (left === 0) continue;
      item.litres += piece.litres * left;
      item.pieces.push({ ...piece, quantity: left });
    }
    if (!universe.some((cell) => lotFits(lot, cell.inside))) item.reason = 'size';
    else item.reason ??= 'room';
    items.set(lot.label, item);
  }
  return [...items.values()];
}
