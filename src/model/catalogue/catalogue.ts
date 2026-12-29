// The catalogue as the rest of YoBriX asks it: the sets by number, what they hold, and the parts.
import {
  type CatalogueFile, type Colour, type Content, FORMAT, MAIN_FILE, type PartInfo, type SetInfo, type Shard, shardFile, shardOf,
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
  readonly #file: CatalogueFile;
  readonly #readFile: ReadFile;
  readonly #sets: Map<string, number>;
  readonly #parts: Map<string, number>;
  readonly #shards = new Map<number, Promise<Shard>>();

  constructor(file: CatalogueFile, readFile: ReadFile) {
    this.#file = file;
    this.#readFile = readFile;
    this.#sets = new Map(file.sets.number.map((number, i) => [number, i]));
    this.#parts = new Map(file.parts.number.map((number, i) => [number, i]));
    this.colours = new Map(file.colours.map((colour) => [colour.id, colour]));
  }

  set(said: string): SetInfo | null {
    const { number, name, year } = this.#file.sets;
    const place = this.#sets.get(setNumber(said));
    return place === undefined ? null : { number: number[place], name: name[place], year: year[place] };
  }

  /** The sets whose number starts so, or whose name has all these words; the latest first. */
  findSets(said: string, most: number): SetInfo[] {
    const words = said.trim().toLocaleLowerCase('en').split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const { number, name, year } = this.#file.sets;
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
    const { categories, parts } = this.#file;
    const size = parts.size[place];
    return {
      number: parts.number[place],
      name: parts.name[place],
      category: categories[parts.category[place]],
      base: parts.number[parts.base[place]],
      size: size && { length: size[0], width: size[1], height: size[2] },
    };
  }

  /** What one copy of a set holds; null when it is not known. */
  async content(said: string): Promise<Content | null> {
    const set = this.set(said);
    if (!set) return null;
    const shard = shardOf(set.number);
    let asked = this.#shards.get(shard);
    if (!asked) {
      asked = this.#readFile(shardFile(shard)).then((bytes) => unpacked<Shard>(bytes));
      this.#shards.set(shard, asked);
      // What failed is asked again the next time.
      asked.catch(() => this.#shards.delete(shard));
    }
    return (await asked)[set.number] ?? null;
  }
}

export async function openCatalogue(readFile: ReadFile): Promise<Catalogue> {
  const file = await unpacked<CatalogueFile>(await readFile(MAIN_FILE));
  if (file.format !== FORMAT) throw new Error(`the catalogue has format ${file.format}, and not ${FORMAT}: it has to be made again`);
  return new Catalogue(file, readFile);
}
