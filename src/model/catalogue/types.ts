// The catalogue as it is kept: small files that a page asks for one by one. It is made on each computer, by `yobrix catalogue`.
import type { Size } from '../containers/containers.ts';

/** Changes when the files are no longer made the same way: those of before are then made again. */
export const FORMAT = 2;
/** The content of the sets is cut in as many files: a page reads those of its sets, and not the 28 000 others. */
export const SHARDS = 256;

/** `catalogue.json.gz`. The parts are in columns: written once a name, a file of 65 000 parts would be three times as large. */
export interface CatalogueFile {
  format: number;
  categories: string[];
  colours: Colour[];
  parts: {
    number: string[];
    name: string[];
    /** Their place in `categories`. */
    category: number[];
    /** The place of the part each one is a variant of; its own when it is none. */
    base: number[];
    /** Millimetres, the longest first; null when no drawing of it is known. */
    size: ([number, number, number] | null)[];
    /** The number of its picture; null when no drawing of it is known. Several parts may have the same. */
    picture: (number | null)[];
  };
  sets: { number: string[]; name: string[]; year: number[] };
}

export interface Colour {
  id: number;
  name: string;
  /** Six digits, without `#`. */
  hex: string;
}

/** What a copy of a set holds, its figures and the sets inside it counted: part, colour, how many, how many to spare, and again. */
export type Content = number[];
/** `sets-<n>.json.gz` */
export type Shard = Record<string, Content>;

/** `pictures-<n>.json.gz`: PNG files in base 64, one after the other. The first files have the pictures that the most sets need. */
export type Pictures = string[];
export const PICTURES = 64;

export interface SetInfo {
  number: string;
  name: string;
  year: number;
}

export interface PartInfo {
  number: string;
  name: string;
  category: string;
  base: string;
  size: Size | null;
}

export const shardFile = (shard: number): string => `sets-${shard}.json.gz`;
export const picturesFile = (picture: number): string => `pictures-${Math.floor(picture / PICTURES)}.json.gz`;
export const MAIN_FILE = 'catalogue.json.gz';

/** The shard of a set, from its number. */
export function shardOf(set: string): number {
  let sum = 0x811c9dc5;
  for (let i = 0; i < set.length; i++) sum = Math.imul(sum ^ set.charCodeAt(i), 0x01000193);
  return (sum >>> 0) % SHARDS;
}
