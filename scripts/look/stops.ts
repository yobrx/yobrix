// The stops of a photo as its page needs them: with the colours of each box, and the circles to draw.
import type { Say } from '../../src/i18n/words.ts';
import type { Spot, Table } from '../../src/model/table/table.ts';
import { type Stop as Told, tableStopsOf } from '../../src/told/stops.ts';
import { type Shelf, badgeOf } from './shelf.ts';

/** `id`: that of the part on this photo; `parts`: the numbers of the catalogue. */
export type Ring = Pick<Spot, 'x' | 'y' | 'reach' | 'isSure' | 'parts'> & { id: string };
export interface Stop extends Pick<Told<Spot>, 'code' | 'name' | 'kind' | 'trip'> {
  ground: string; ink: string; edge: string;
  /** What leaves the table to be looked at again: it has no box. */
  isApart: boolean;
  rings: Ring[];
}

const DOUBT = '#c2410c';

export function drawnStops({ spots }: Table, { project, places }: Shelf, say: Say): Stop[] {
  return tableStopsOf(spots, (part) => places.get(part)?.[0], project.containers, say).map(({ cell, code, name, kind, trip, entries }) => {
    const { ground, ink, edge } = cell ? badgeOf(cell, project) : { ground: DOUBT, ink: '#fff', edge: DOUBT };
    const rings = entries.map(({ seen: { id, x, y, reach, isSure, parts: known }, parts }) =>
      ({ id: `${id} ${code}`, x, y, reach, isSure: isSure && !!cell, parts: known.length ? parts : [] }));
    return { code, name, kind, trip, ground, ink, edge, isApart: !cell, rings };
  });
}
