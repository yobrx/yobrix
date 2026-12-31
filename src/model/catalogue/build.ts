// Makes the catalogue from the files that Rebrickable gives to download, and the measures of the parts.
import { ALIKE_FILE, type Alike, type Relation, alikeIn, basesOf } from './bases.ts';
import { type Inside, type Inventories, type InventoryLine, contentsOf } from './contents.ts';
import { rowsOf } from './csv.ts';
import { PHOTOS_FILE, type Photos, photosIn } from './photos.ts';
import { USUAL_FILE, type Usual, usualIn } from '../parts/usual.ts';
import { type CatalogueFile, FORMAT, MAIN_FILE, SHARDS, type Shard, shardFile, shardOf } from './types.ts';

/** The files needed, as Rebrickable names them, without `.csv.gz`. */
export const SOURCES = [
  'part_categories', 'colors', 'parts', 'part_relationships', 'sets', 'inventories', 'inventory_parts', 'inventory_minifigs', 'inventory_sets',
] as const;
export type Source = typeof SOURCES[number];
/** The category of a part that Rebrickable names without telling anything of it. */
const UNKNOWN = 'Unknown';
type ReadSource = (source: Source) => string;

export type Measures = CatalogueFile['parts']['size'][number];
/** Gives the measures of a part. */
export type Measure = (part: string) => Measures;
/** Gives the name of the drawing of a part. */
export type DrawingOf = (part: string) => string | undefined;

export function relationsOf(readSource: ReadSource): Relation[] {
  const rows = rowsOf(readSource('part_relationships'), 'part_relationships', ['rel_type', 'child_part_num', 'parent_part_num']);
  return [...rows].map(([type, child, parent]) => ({ type, child, parent }));
}

function add<T>(to: Map<number, T[]>, key: number, one: T): void {
  const known = to.get(key);
  if (known) known.push(one);
  else to.set(key, [one]);
}

function insides(text: string, file: Source, owner: string): Map<number, Inside[]> {
  const found = new Map<number, Inside[]>();
  for (const [id, one, quantity] of rowsOf(text, file, ['inventory_id', owner, 'quantity']))
    add(found, Number(id), { owner: one, quantity: Number(quantity) });
  return found;
}

/** `placeOf`: the place of a part in the catalogue. */
function inventories(readSource: ReadSource, placeOf: (part: string) => number): Inventories {
  const parts = new Map<number, InventoryLine[]>();
  const lines = rowsOf(readSource('inventory_parts'), 'inventory_parts', ['inventory_id', 'part_num', 'color_id', 'quantity', 'is_spare']);
  for (const [id, part, colour, quantity, spare] of lines)
    add(parts, Number(id), { part: placeOf(part), colour: Number(colour), quantity: Number(quantity), isSpare: spare === 'True' });
  return {
    lists: [...rowsOf(readSource('inventories'), 'inventories', ['id', 'version', 'set_num'])]
      .map(([id, version, owner]) => ({ id: Number(id), version: Number(version), owner })),
    parts,
    figures: insides(readSource('inventory_minifigs'), 'inventory_minifigs', 'fig_num'),
    sets: insides(readSource('inventory_sets'), 'inventory_sets', 'set_num'),
  };
}

function partsOf(readSource: ReadSource, measure: Measure): Pick<CatalogueFile, 'categories' | 'parts'> {
  const categories = [...rowsOf(readSource('part_categories'), 'part_categories', ['id', 'name'])];
  const categoryPlaces = new Map(categories.map(([id], i) => [id, i]));
  const rows = [...rowsOf(readSource('parts'), 'parts', ['part_num', 'name', 'part_cat_id'])];
  const places = new Map(rows.map(([number], i) => [number, i]));
  const baseOf = basesOf(relationsOf(readSource), (part) => places.has(part));
  return {
    categories: categories.map(([, name]) => name),
    parts: {
      number: rows.map(([number]) => number),
      name: rows.map(([, name]) => name),
      category: rows.map(([number, , id]) => {
        const place = categoryPlaces.get(id);
        if (place === undefined) throw new Error(`parts: category ${id} of ${number} is not in part_categories`);
        return place;
      }),
      base: rows.map(([number], i) => places.get(baseOf(number)) ?? i),
      size: rows.map(([number]) => measure(number)),
      picture: [],
    },
  };
}

/** Gives the place of a part, and adds those that the sets hold and that Rebrickable does not list: there are always a few. */
function placesIn({ categories, parts }: Pick<CatalogueFile, 'categories' | 'parts'>): (part: string) => number {
  const places = new Map(parts.number.map((number, i) => [number, i]));
  return (part) => {
    const known = places.get(part);
    if (known !== undefined) return known;
    if (categories.at(-1) !== UNKNOWN) categories.push(UNKNOWN);
    const place = parts.number.push(part) - 1;
    parts.name.push(part);
    parts.category.push(categories.length - 1);
    parts.base.push(place);
    parts.size.push(null);
    places.set(part, place);
    return place;
  };
}

/** Gives each part its picture. They are numbered from the one that the most sets need: a page finds nearly all of its own in few files. */
function picturesOf(parts: CatalogueFile['parts'], shards: Shard[], drawingOf: DrawingOf): string[] {
  const needed = new Map<string, number>();
  for (const content of shards.flatMap((shard) => Object.values(shard)))
    for (let at = 0; at < content.length; at += 4) {
      const drawing = drawingOf(parts.number[content[at]]);
      if (drawing) needed.set(drawing, (needed.get(drawing) ?? 0) + 1);
    }
  const drawings = [...needed].sort(([a, first], [b, second]) => second - first || (a < b ? -1 : 1)).map(([drawing]) => drawing);
  const places = new Map(drawings.map((drawing, i) => [drawing, i]));
  parts.picture = parts.number.map((number) => places.get(drawingOf(number) ?? '') ?? null);
  return drawings;
}

export interface MadeCatalogue {
  /** By name. A set without any list of parts is left out: there is nothing to sort in it. */
  files: Map<string, CatalogueFile | Shard | Photos | Usual | Alike>;
  /** The drawings to make pictures of, in their order. */
  drawings: string[];
}

export function buildCatalogue(readSource: ReadSource, measure: Measure, drawingOf: DrawingOf): MadeCatalogue {
  const known = partsOf(readSource, measure);
  const contentOf = contentsOf(inventories(readSource, placesIn(known)));
  const shards = Array.from({ length: SHARDS }, (): Shard => ({}));
  const sets: CatalogueFile['sets'] = { number: [], name: [], year: [] };
  for (const [number, name, year] of rowsOf(readSource('sets'), 'sets', ['set_num', 'name', 'year'])) {
    const content = contentOf(number);
    if (!content) continue;
    shards[shardOf(number)][number] = content;
    sets.number.push(number);
    sets.name.push(name);
    sets.year.push(Number(year));
  }
  const drawings = picturesOf(known.parts, shards, drawingOf);
  const colours = [...rowsOf(readSource('colors'), 'colors', ['id', 'name', 'rgb'])].map(([id, name, hex]) => ({ id: Number(id), name, hex }));
  const main: CatalogueFile = { format: FORMAT, ...known, colours, sets };
  return {
    drawings,
    files: new Map<string, CatalogueFile | Shard | Photos | Usual | Alike>([
      [MAIN_FILE, main],
      [USUAL_FILE, usualIn(main, shards)],
      [ALIKE_FILE, alikeIn(relationsOf(readSource))],
      [PHOTOS_FILE, photosIn(readSource('inventory_parts'))],
      ...shards.map((shard, i) => [shardFile(i), shard] as const),
    ]),
  };
}
