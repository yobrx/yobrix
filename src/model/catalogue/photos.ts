// The photos of the parts, as Rebrickable has them: the catalogue only holds their links, and each computer gets its own.
import { rowsOf } from './csv.ts';

export const PHOTOS_FILE = 'photos.json.gz';
/** Where Rebrickable keeps them. */
export const PHOTOS_FROM = 'https://cdn.rebrickable.com/media/';
/** `photos.json.gz`. By number of part: a colour, the end of the link of its photo, and again. */
export type Photos = Record<string, (number | string)[]>;

/** Greys, white, black and tan: they show the shape of a part, and not one colour among others. */
const NEUTRAL = [71, 7, 72, 8, 15, 0, 19];

/** Whether it is the end of a link to a photo, and can name a file: nothing of it leads out of a folder. */
export const isPhoto = (link: string): boolean => /^parts(\/[\w-][\w.-]*)+\.(jpg|jpeg|png|webp)$/.test(link);

/** The photos of the lists of parts of Rebrickable, one for each colour of a part. */
export function photosIn(inventoryParts: string): Photos {
  const photos = new Map<string, Map<number, string>>();
  for (const [part, colour, link] of rowsOf(inventoryParts, 'inventory_parts', ['part_num', 'color_id', 'img_url'])) {
    const end = link.startsWith(PHOTOS_FROM) ? link.slice(PHOTOS_FROM.length) : '';
    if (!isPhoto(end)) continue;
    const known = photos.get(part) ?? new Map<number, string>();
    if (!known.has(Number(colour))) known.set(Number(colour), end);
    photos.set(part, known);
  }
  return Object.fromEntries([...photos].map(([part, links]) => [part, [...links].flat()]));
}

/** By colour. */
function linksOf(photos: Photos, number: string): Map<number, string> {
  const known = photos[number] ?? [];
  const links = new Map<number, string>();
  for (let at = 0; at < known.length; at += 2) links.set(Number(known[at]), String(known[at + 1]));
  return links;
}

/** The photo of a part in this very colour. */
export const photoIn = (photos: Photos, number: string, colour: number): string | null => linksOf(photos, number).get(colour) ?? null;

/** The photo to show of a part: in a neutral colour one has, else in the one that one has the most of, else in any. */
export function photoOf(photos: Photos, { number, colours }: { number: string; colours: ReadonlyMap<number, number> }): string | null {
  const links = linksOf(photos, number);
  const owned = [...colours].sort(([a, many], [b, more]) => more - many || a - b).map(([colour]) => colour);
  const wanted = [...NEUTRAL.filter((colour) => colours.has(colour)), ...owned, ...NEUTRAL, ...links.keys()];
  return links.get(wanted.find((colour) => links.has(colour)) ?? NaN) ?? null;
}
