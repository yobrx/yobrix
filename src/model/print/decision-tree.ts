// The decision tree: from a part in the hand to its box, by what one sees of it. First what it looks like, then its size, then its place.
// It is made of the plan: another plan gives another tree. What there is the most of to sort is asked first.
import type { Pictured } from './in-pictures.ts';
import { type Kind, type Shape, type Studs, shapeOf, studsIn } from './shapes.ts';
import type { Tile } from './tiles.ts';

/** A part in one of its places. */
interface One {
  tile: Tile;
  place: Pictured;
  shape: Shape;
  studs: Studs | null;
}

/** An example. `studs`: to write under it, for all the pictures have the same size on paper. */
export interface Example {
  tile: Tile;
  studs: Studs | null;
}

export interface Answer {
  /** The smallest and the largest, the same when there is one size; null when it is not by its size that one knows it. */
  sizes: [Studs, Studs] | null;
  /** The same size goes to other places too, and these are the high ones. */
  isTall: boolean;
  /** Its size is not enough: other parts of this size, or of this shape, go elsewhere. */
  isShared: boolean;
  place: Pictured;
  examples: Example[];
}

export interface Question {
  shape: Shape;
  answers: Answer[];
}

export interface Branch {
  kind: Kind;
  sizes: [Studs, Studs] | null;
  examples: Example[];
  /** Where all of it goes, when it is a single place: there is nothing more to ask. */
  only: Pictured | null;
  questions: Question[];
}

const EXAMPLES = 4;
/** On the first page. */
const FIRST_EXAMPLES = 5;

const sum = (all: One[], of: 'now' | 'quantity'): number => all.reduce((total, { tile }) => total + tile[of], 0);
/** What there is the most of to sort now first, then what there is the most of. */
const byCount = (a: One[], b: One[]): number => sum(b, 'now') - sum(a, 'now') || sum(b, 'quantity') - sum(a, 'quantity');
const bySize = (a: Studs, b: Studs): number => a.width - b.width || a.length - b.length;
const areaOf = ({ width, length }: Studs): number => Math.max(1, width) * length;
const isSame = (a: Studs, b: Studs): boolean => bySize(a, b) === 0;

/** The smallest part and the largest, as one sees them. */
function sizesOf(all: One[]): Answer['sizes'] {
  const known = all.flatMap(({ studs }) => studs ?? []).sort((a, b) => areaOf(a) - areaOf(b) || bySize(a, b));
  return known.length ? [known[0], known[known.length - 1]] : null;
}

/** The most numerous, and always the largest: without it, one would think that they are all small. */
function examplesOf(all: One[], most: number): Example[] {
  const sizes = sizesOf(all);
  const isWide = sizes !== null && !isSame(...sizes);
  const largest = isWide ? all.find(({ studs }) => studs && isSame(studs, sizes[1])) : undefined;
  const seen = new Set<string>(largest && [largest.tile.number]);
  const first = [...all].sort((a, b) => byCount([a], [b]))
    .filter(({ tile: { number } }) => !seen.has(number) && seen.add(number)).slice(0, most - (largest ? 1 : 0));
  return [...first.map(({ tile }) => ({ tile, studs: null })), ...(largest ? [{ tile: largest.tile, studs: largest.studs }] : [])];
}

const byPlace = (all: One[]): One[][] => [...Map.groupBy(all, ({ place }) => place).values()].sort(byCount);

const lowest = (all: One[]): number => Math.min(...all.map(({ studs }) => studs?.height ?? 1));

/** What goes to one place among those of a size, or of several that follow each other. */
interface Lot { all: One[]; isTall: boolean; isShared: boolean }

/** Joins the lots that follow each other and go whole to the same place: "1×8 to 1×16". */
function joined(groups: Lot[][]): Lot[][] {
  return groups.reduce<Lot[][]>((done, group) => {
    const last = done.at(-1);
    const isNext = last?.length === 1 && group.length === 1 && last[0].all[0].place === group[0].all[0].place;
    return isNext ? [...done.slice(0, -1), [{ ...last[0], all: [...last[0].all, ...group[0].all] }]] : [...done, group];
  }, []);
}

function lotsOf(same: One[]): Lot[] {
  const places = byPlace(same);
  const low = lowest(same);
  return places.map((all) => ({ all, isTall: places.length > 1 && lowest(all) > Math.max(1, low), isShared: places.length > 1 }));
}

function answersTo(all: One[]): Answer[] {
  const sized = all.filter(({ studs }) => studs);
  const widths = Map.groupBy(sized.sort((a, b) => bySize(a.studs!, b.studs!)), ({ studs }) => studs!.width);
  // By length for each width, then the widths that go whole to one place.
  const lots = joined([...widths.values()].map((wide) => {
    const lengths = Map.groupBy(wide, ({ studs }) => studs!.length);
    return joined([...lengths.values()].map(lotsOf)).flat();
  }));
  const others = byPlace(all.filter(({ studs }) => !studs));
  const rest = others.map((one): Lot => ({ all: one, isTall: false, isShared: others.length > 1 || sized.length > 0 }));
  return [...lots.flat(), ...rest].map(({ all: own, ...told }) =>
    ({ ...told, sizes: sizesOf(own), place: own[0].place, examples: examplesOf(own, EXAMPLES) }));
}

/** What is left once the other questions are asked comes last. */
const isLast = (name: string): number => Number(name === 'misc' || /other$/i.test(name));

export function decisionTree(places: Pictured[]): Branch[] {
  const all = places.flatMap((place) => place.tiles.map((tile) => {
    const { shape, kind } = shapeOf(tile.category, tile.name);
    return { kind, one: { tile, place, shape, studs: studsIn(shape, tile.name) } };
  }));
  const kinds = [...Map.groupBy(all, ({ kind }) => kind)].map(([kind, own]) => ({ kind, own: own.map(({ one }) => one) }));
  return kinds.sort((a, b) => isLast(a.kind) - isLast(b.kind) || byCount(a.own, b.own)).map(({ kind, own }) => {
    const shapes = [...Map.groupBy(own, ({ shape }) => shape)].sort(([a, one], [b, other]) => isLast(a) - isLast(b) || byCount(one, other));
    const isOne = new Set(own.map(({ place }) => place)).size === 1;
    return {
      kind, sizes: sizesOf(own), examples: examplesOf(own, FIRST_EXAMPLES), only: isOne ? own[0].place : null,
      questions: isOne ? [] : shapes.map(([shape, ones]) => ({ shape, answers: answersTo(ones) })),
    };
  });
}
