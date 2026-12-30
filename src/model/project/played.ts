// What a project says of the colours: the boxes they are in, and the stars that were won.
import type { UnitPlace } from '../containers/containers.ts';
import { type ByColour, PART_COLOURS } from '../colours/colours.ts';
import { type Play, STEPS } from '../colours/play.ts';
import type { Reader } from './reader.ts';

function byColour<T>(reader: Reader, read: (name: string) => T): ByColour<T> {
  reader.namesAmong(PART_COLOURS);
  return Object.fromEntries(PART_COLOURS.filter((one) => reader.has(one)).map((one) => [one, read(one)]));
}

export const colourBoxesIn = (reader: Reader): ByColour<UnitPlace> => byColour(reader, (name) => {
  const place = reader.inner(name);
  return { container: place.text('container'), unit: place.whole('unit', 1, 1000) };
});

export function playIn(reader: Reader): Play {
  const stars = reader.maybe('stars');
  return { stars: stars ? byColour(stars, (name) => stars.whole(name, 0, STEPS.length)) : {}, cups: reader.has('cups') ? reader.whole('cups', 0, 1_000_000) : 0 };
}
