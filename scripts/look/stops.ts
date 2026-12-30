// The parts of a photo, box by box, in the order that opens each case and each large box only once.
import type { Say } from '../../src/i18n/words.ts';
import { sortTold, unitLabel } from '../../src/told/labels.ts';
import type { Around, Group } from './groups.ts';
import { type Place, type Shelf, badgeOf } from './shelf.ts';

/** A circle on the photo. */
export interface Ring { x: number; y: number; reach: number; isSure: boolean }
/** A box to put parts in, and what is carried with it: its trip. */
export interface Stop {
  code: string; name: string; kind: string; trip: string;
  ground: string; ink: string; edge: string;
  rings: Ring[];
}

const DOUBT = '#c2410c';
/** The part of the width that is circled around a point when nothing was said. */
const REACH = 1 / 25;
const TRIPS = ['case', 'carried', 'alone', 'unknown'] as const;
type Trip = (typeof TRIPS)[number];

const inOrder = (one: string, other: string): number => one.localeCompare(other, 'en', { numeric: true });

function stopAt(place: Place, project: Shelf['project'], say: Say): [Trip, Stop] {
  const { code, name, inside, container, ground, ink, edge } = badgeOf(place, project);
  const within = inside && say('find.inside', { box: inside });
  const stop = { code: code || name, name, kind: [sortTold(container, say), within].filter(Boolean).join(', '), ground, ink, edge, rings: [] };
  if (container.cells > 1) {
    const unit = unitLabel(container, place.unit);
    return ['case', { ...stop, trip: say('tidy.case', { code: unit.code || unit.name }) }];
  }
  return inside ? ['carried', { ...stop, trip: say('tidy.box', { code: inside }) }] : ['alone', { ...stop, trip: say('tidy.others') }];
}

/** `width`: that of the photo. A part in several places goes to the first one; a group with a part that has none is not known. */
export function stopsOf(groups: Group[], { project, places }: Pick<Shelf, 'project' | 'places'>, width: number, say: Say): Stop[] {
  const stops = new Map<string, [Trip, Stop]>();
  const unknown: [Trip, Stop] = ['unknown', {
    code: '?', name: say('tidy.unknown'), kind: '', trip: say('tidy.others'), ground: DOUBT, ink: '#fff', edge: DOUBT, rings: [],
  }];
  const ringOf = ([x, y, reach = width * REACH]: Around, isSure: boolean): Ring => ({ x, y, reach, isSure });
  for (const { parts = [], at, isSure = true } of groups) {
    const homes = parts.map((number) => places.get(number)?.[0]);
    const isKnown = homes.length > 0 && homes.every((home) => home);
    const found = isKnown ? homes.map((home) => stopAt(home!, project, say)) : [unknown];
    for (const [code, one] of new Map(found.map((each) => [each[1].code, each]))) {
      if (!stops.has(code)) stops.set(code, one);
      stops.get(code)![1].rings.push(...at.map((point) => ringOf(point, isKnown && isSure)));
    }
  }
  return [...stops.values()].sort(([trip, one], [other, two]) =>
    TRIPS.indexOf(trip) - TRIPS.indexOf(other) || inOrder(one.trip, two.trip) || inOrder(one.code, two.code)).map(([, stop]) => stop);
}
