// The photos on what is printed: those that are on this computer, and the others, that a person may get from Rebrickable.
import { useState } from 'react';
import type { PhotoStore } from '../browser/photos.ts';
import type { Say } from '../i18n/words.ts';
import type { Catalogue } from '../model/catalogue/catalogue.ts';
import type { PartTotal } from '../model/parts/parts.ts';
import { collectionOf } from '../model/project/collection.ts';
import type { Work } from './work.ts';

export interface Photos {
  /** The address of the photo of each part that has one here. */
  addresses: Map<string, string>;
  /** Those that Rebrickable has, and that are not here. */
  missing: string[];
}

/** How many are asked for before the page tells how far it is. */
const STEP = 20;

export async function photosOf(parts: PartTotal[], catalogue: Catalogue, store: PhotoStore): Promise<Photos> {
  const links = await catalogue.photos(parts);
  const missing = await store.missing([...new Set(links.values())]);
  const lacking = new Set(missing);
  const here = [...links].filter(([, link]) => !lacking.has(link));
  return { missing, addresses: new Map(here.map(([part, link]) => [part, store.addressOf(link)])) };
}

/** The photos of all the parts of the collection. */
export async function photosHere({ project, catalogue }: Pick<Work, 'project' | 'catalogue'>, store: PhotoStore, say: Say): Promise<Photos> {
  const { parts } = await collectionOf({ ...project, sets: project.sets.map((set) => ({ ...set, isBuilt: false })) }, catalogue);
  await catalogue.photos([]).catch(() => { throw new Error(say('photos.unknown')); });
  return await photosOf(parts, catalogue, store);
}

/** `onDone`: some came, or none will any more. */
export function useGettingPhotos(store: PhotoStore | null, onDone: () => void, onFault: (error: unknown) => void) {
  /** How many are still to come; null when none was asked for. */
  const [left, setLeft] = useState<number | null>(null);
  const get = async (links: string[]) => {
    if (!store || left !== null) return;
    try {
      for (let at = 0; at < links.length; at += STEP) {
        setLeft(links.length - at);
        await store.get(links.slice(at, at + STEP));
      }
    } catch (error) {
      onFault(error);
    }
    setLeft(null);
    onDone();
  };
  return { left, get };
}
