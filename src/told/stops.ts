// What lies on a table, box by box, in the order that opens each case and each large box only once.
import type { Say } from '../i18n/words.ts';
import type { Container } from '../model/containers/containers.ts';
import { placeKey } from '../model/plan/held.ts';
import type { Cell } from '../model/plan/types.ts';
import { placeLabel, sortTold, unitLabel } from './labels.ts';

/** What goes there of one thing that was seen: a pile may go in several boxes. */
export interface Entry<T> { seen: T; parts: string[] }
export interface Stop<T> {
  /** `placeKey`, or `?` for what has no place or is not known. */
  key: string;
  cell: Cell | null;
  code: string;
  name: string;
  /** What one looks for on the shelf. */
  kind: string;
  /** What one opens once for several boxes. */
  trip: string;
  entries: Entry<T>[];
}

export const UNKNOWN = '?';
const TRIPS = ['case', 'carried', 'alone', 'unknown'] as const;
type Trip = (typeof TRIPS)[number];
type Way<T> = Stop<T> & { by: Trip };

const inOrder = (one: string, other: string): number => one.localeCompare(other, 'en', { numeric: true });

function wayTo<T>(cell: Cell, containers: Container[], say: Say): Way<T> {
  const container = containers.find(({ id }) => id === cell.container)!;
  const { code, name, inside } = placeLabel(container, cell, containers);
  const kind = [sortTold(container, say), inside && say('find.inside', { box: inside })].filter(Boolean).join(', ');
  const stop = { key: placeKey(cell), cell, code: code || name, name, kind, entries: [] };
  if (container.cells > 1) {
    const unit = unitLabel(container, cell.unit);
    return { ...stop, by: 'case', trip: say('tidy.case', { code: unit.code || unit.name }) };
  }
  return inside ? { ...stop, by: 'carried', trip: say('tidy.box', { code: inside }) } : { ...stop, by: 'alone', trip: say('tidy.others') };
}

/** `homeOf`: the cell of a part. What has none comes last. */
export function stopsOf<T extends { parts: string[] }>(
  all: T[], homeOf: (part: string) => Cell | null | undefined, containers: Container[], say: Say,
): Stop<T>[] {
  const ways = new Map<string, Way<T>>();
  const put = (seen: T, part: string) => {
    const home = homeOf(part);
    const key = home ? placeKey(home) : UNKNOWN;
    const way = ways.get(key) ?? (home ? wayTo<T>(home, containers, say) : {
      key, cell: null, code: UNKNOWN, name: say('tidy.unknown'), kind: '', trip: say('tidy.others'), by: 'unknown' as const, entries: [],
    });
    ways.set(key, way);
    const entry = way.entries.find((one) => one.seen === seen);
    if (!entry) way.entries.push({ seen, parts: [part] });
    else if (!entry.parts.includes(part)) entry.parts.push(part);
  };
  for (const seen of all) for (const part of seen.parts.length ? seen.parts : [UNKNOWN]) put(seen, part);
  return [...ways.values()].sort((one, other) => TRIPS.indexOf(one.by) - TRIPS.indexOf(other.by)
    || inOrder(one.trip, other.trip) || inOrder(one.code, other.code)).map(({ by: _, ...stop }) => stop);
}

/** Those of a table: what has no box, or is not known, leaves it first, to be looked at again once all the others are put away. */
export function tableStopsOf<T extends { parts: string[] }>(...given: Parameters<typeof stopsOf<T>>): Stop<T>[] {
  const say = given[3];
  const stops = stopsOf(...given);
  const apart = stops.filter(({ cell }) => !cell).map((stop) => ({ ...stop, kind: say('tidy.unknownHow'), trip: say('tidy.apart') }));
  return [...apart, ...stops.filter(({ cell }) => cell)];
}
