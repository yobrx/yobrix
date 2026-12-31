// What a search shows: each part with its picture and its places, then the places that are only called so.
import { useEffect, useState } from 'react';
import type { PhotoStore } from '../browser/photos.ts';
import type { Catalogue } from '../model/catalogue/catalogue.ts';
import type { PartTotal } from '../model/parts/parts.ts';
import { placeKey } from '../model/plan/held.ts';
import { cellsInOrder, placesOf } from '../model/plan/places.ts';
import type { Cell, Plan } from '../model/plan/types.ts';
import { photosOf } from './photos.ts';

/** One reads no more than that, and adds a word. */
const MOST = 60;
/** How long one stops typing before the pictures are asked for, in milliseconds. */
const PAUSE = 120;

export interface Found {
  parts: PartTotal[];
  /** By `placeKey`: see `findCells`. */
  cells: Set<string>;
  /** Where the parts would go that the plan does not know, by number. */
  likely?: Map<string, Cell[]>;
}

export interface Finds {
  parts: { part: PartTotal; cells: Cell[] }[];
  /** How many parts are not shown. */
  more: number;
  /** The cells that hold none of these parts, and whose name says what is searched. */
  named: Cell[];
}

/** The place that holds the most pieces of what is found comes first: it is nearly always the one that is looked for. */
export function findsOf(plan: Plan, { parts, cells, likely }: Found): Finds {
  const places = placesOf(plan);
  const found = parts.map((part) => ({ part, cells: places.get(part.number) ?? likely?.get(part.number) ?? [] }));
  const counts = new Map<string, number>();
  for (const { part, cells: [cell] } of found)
    if (cell) counts.set(placeKey(cell), (counts.get(placeKey(cell)) ?? 0) + part.quantity);
  const order = new Map(cellsInOrder(plan).map((cell, i) => [placeKey(cell), i]));
  const rank = ([cell]: Cell[]) => {
    const key = cell ? placeKey(cell) : '';
    return { count: counts.get(key) ?? 0, at: order.get(key) ?? 0 };
  };
  const sorted = found.toSorted((a, b) => {
    const [one, other] = [rank(a.cells), rank(b.cells)];
    return other.count - one.count || one.at - other.at || b.part.quantity - a.part.quantity;
  });
  const holding = new Set(found.flatMap((one) => one.cells.map(placeKey)));
  return {
    parts: sorted.slice(0, MOST), more: Math.max(0, sorted.length - MOST),
    named: cellsInOrder(plan).filter((cell) => cells.has(placeKey(cell)) && !holding.has(placeKey(cell))),
  };
}

/** The address of the picture of each of these parts: the photo that is on this computer, else the drawing. */
async function picturesOf(parts: PartTotal[], catalogue: Catalogue, store: PhotoStore | null): Promise<Map<string, string>> {
  const [drawings, photos] = await Promise.all([
    catalogue.pictures(parts.map(({ number }) => number)),
    // Without them, the drawings are enough to know a part.
    store ? photosOf(parts, catalogue, store).catch(() => null) : null,
  ]);
  return new Map([...drawings, ...photos?.addresses ?? []]);
}

export function usePictures({ parts }: Pick<Finds, 'parts'>, catalogue: Catalogue, store: PhotoStore | null, onFault: (error: unknown) => void) {
  const [pictures, setPictures] = useState<ReadonlyMap<string, string>>(new Map());
  const asked = parts.map(({ part }) => part.number).join(' ');
  useEffect(() => {
    let isLate = false;
    const timer = setTimeout(() => {
      picturesOf(parts.map(({ part }) => part), catalogue, store).then((made) => { if (!isLate) setPictures(made); }, onFault);
    }, PAUSE);
    return () => {
      isLate = true;
      clearTimeout(timer);
    };
  }, [asked, catalogue, store]);
  return pictures;
}
