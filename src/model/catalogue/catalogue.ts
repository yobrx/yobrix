// The catalogue as the rest of YoBriX asks it: the sets by number, what they hold, and the parts.
import { ALIKE_FILE, type Alike } from './bases.ts';
import { PHOTOS_FILE, type Photos, photoIn, photoOf } from './photos.ts';
import { USUAL_FILE, type Usual, usualIn } from '../parts/usual.ts';
import {
  type CatalogueFile, type Colour, type Content, FORMAT, MAIN_FILE, PICTURES, type PartInfo, type Pictures, type SetInfo,
  type Shard, SHARDS, picturesFile, shardFile, shardOf,
} from './types.ts';

/** Gives a file of the catalogue as it is kept, compressed: from the disk, from a site, from what a browser keeps. */
export type ReadFile = (name: string) => Promise<Uint8Array<ArrayBuffer>>;

/** `10305` is the same as `10305-1`: the end says which version, nearly always the first. */
export const setNumber = (said: string): string => {
  const number = said.trim();
  return !number || number.includes('-') ? number : `${number}-1`;
};

async function unpacked<T>(bytes: Uint8Array<ArrayBuffer>): Promise<T> {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(stream).json() as T;
}

export class Catalogue {
  readonly colours: ReadonlyMap<number, Colour>;
  readonly #main: CatalogueFile;
  readonly #readFile: ReadFile;
  readonly #sets: Map<string, number>;
  readonly #parts: Map<string, number>;
  /** What was asked for, by name of file: once is enough. */
  readonly #asked = new Map<string, Promise<unknown>>();
  #all: PartInfo[] | undefined;
  #usual: Promise<Usual> | undefined;

  constructor(file: CatalogueFile, readFile: ReadFile) {
    this.#main = file;
    this.#readFile = readFile;
    this.#sets = new Map(file.sets.number.map((number, i) => [number, i]));
    this.#parts = new Map(file.parts.number.map((number, i) => [number, i]));
    this.colours = new Map(file.colours.map((colour) => [colour.id, colour]));
  }

  set(said: string): SetInfo | null {
    const { number, name, year } = this.#main.sets;
    const place = this.#sets.get(setNumber(said));
    return place === undefined ? null : { number: number[place], name: name[place], year: year[place] };
  }

  /** The sets whose number starts so, or whose name has all these words; the latest first. */
  findSets(said: string, most: number): SetInfo[] {
    const words = said.trim().toLocaleLowerCase('en').split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const { number, name, year } = this.#main.sets;
    const found: SetInfo[] = [];
    for (const [i, one] of name.entries()) {
      const plain = one.toLocaleLowerCase('en');
      if (number[i].startsWith(words[0]) && words.length === 1 || words.every((word) => plain.includes(word)))
        found.push({ number: number[i], name: one, year: year[i] });
    }
    return found.sort((a, b) => b.year - a.year).slice(0, most);
  }

  part(number: string): PartInfo | null {
    const place = this.#parts.get(number);
    return place === undefined ? null : this.partAt(place);
  }

  /** `place`: as a content names it. */
  partAt(place: number): PartInfo {
    const { categories, parts } = this.#main;
    const size = parts.size[place];
    return {
      number: parts.number[place],
      name: parts.name[place],
      category: categories[parts.category[place]],
      base: parts.number[parts.base[place]],
      size: size && { length: size[0], width: size[1], height: size[2] },
    };
  }

  /** Every part there is. */
  parts(): PartInfo[] {
    this.#all ??= this.#main.parts.number.map((_, place) => this.partAt(place));
    return this.#all;
  }

  /** What one copy of a set holds; null when it is not known. */
  async content(said: string): Promise<Content | null> {
    const set = this.set(said);
    return set && ((await this.#file<Shard>(shardFile(shardOf(set.number))))[set.number] ?? null);
  }

  /** The pictures of these parts, by number, as an address that a page can show. Those without a drawing are left out. */
  async pictures(numbers: string[]): Promise<Map<string, string>> {
    const found = new Map<string, string>();
    await Promise.all(numbers.map(async (number) => {
      const place = this.#parts.get(number);
      const picture = place === undefined ? null : this.#main.parts.picture[place];
      if (picture === null) return;
      const file = await this.#file<Pictures>(picturesFile(picture));
      if (file[picture % PICTURES]) found.set(number, `data:image/png;base64,${file[picture % PICTURES]}`);
    }));
    return found;
  }

  /** The end of the link of the photo of each of these parts, by number. Those that Rebrickable has no photo of are left out. */
  async photos(parts: { number: string; colours: ReadonlyMap<number, number> }[]): Promise<Map<string, string>> {
    const photos = await this.#file<Photos>(PHOTOS_FILE);
    return new Map(parts.flatMap((part): [string, string][] => {
      const link = photoOf(photos, part);
      return link ? [[part.number, link]] : [];
    }));
  }

  /** The same, in this very colour, in the order they are asked for; null where there is none. */
  async photosIn(parts: { number: string; colour: number }[]): Promise<(string | null)[]> {
    const photos = await this.#file<Photos>(PHOTOS_FILE);
    return parts.map(({ number, colour }) => photoIn(photos, number, colour));
  }

  /** The other parts that can stand for each one. A catalogue made before there was a file of them knows none. */
  async alike(): Promise<ReadonlyMap<string, string[]>> {
    const groups = await this.#file<Alike>(ALIKE_FILE).catch((): Alike => []);
    const others = (group: string[]) => group.map((one): [string, string[]] => [one, group.filter((other) => other !== one)]);
    return new Map(groups.flatMap(others));
  }

  /** The parts that people usually have. A catalogue made before there was a file of them has all that is needed to count them. */
  usual(): Promise<Usual> {
    this.#usual ??= this.#file<Usual>(USUAL_FILE).catch(async () => {
      const files = Array.from({ length: SHARDS }, (_, i) => this.#file<Shard>(shardFile(i)));
      return usualIn(this.#main, await Promise.all(files));
    });
    // What failed is asked again the next time.
    this.#usual.catch(() => { this.#usual = undefined; });
    return this.#usual;
  }

  #file<T>(name: string): Promise<T> {
    const known = this.#asked.get(name);
    if (known) return known as Promise<T>;
    const asked = this.#readFile(name).then((bytes) => unpacked<T>(bytes));
    this.#asked.set(name, asked);
    // What failed is asked again the next time.
    asked.catch(() => this.#asked.delete(name));
    return asked;
  }
}

export async function openCatalogue(readFile: ReadFile): Promise<Catalogue> {
  const file = await unpacked<CatalogueFile>(await readFile(MAIN_FILE));
  if (file.format !== FORMAT) throw new Error(`the catalogue has format ${file.format}, and not ${FORMAT}: it has to be made again`);
  return new Catalogue(file, readFile);
}
