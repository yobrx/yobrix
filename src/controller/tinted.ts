// The picture of each part in its own colour: its photo when it is on this computer, else its drawing, painted.
import { useEffect, useMemo, useState } from 'react';
import type { PhotoStore } from '../browser/photos.ts';
import type { Catalogue } from '../model/catalogue/catalogue.ts';
import { type InColour, needKey } from '../model/picking/needs.ts';
import { useGettingPhotos } from './photos.ts';

export interface Tinted {
  address: string;
  /** The colour to paint it with. */
  paint?: number;
}
interface Shown { pictures: Map<string, Tinted>; missing: string[] }
const NOTHING: Shown = { pictures: new Map(), missing: [] };

/** `links`: what `photosIn` says of each of these parts. */
async function shownFor(parts: InColour[], catalogue: Catalogue, store: PhotoStore | null): Promise<Shown> {
  const [drawings, links] = await Promise.all([
    catalogue.pictures(parts.map(({ number }) => number)),
    // Without them, the drawings are enough to know a part.
    store ? catalogue.photosIn(parts).catch(() => []) : [],
  ]);
  const missing = store ? await store.missing([...new Set(links.flatMap((link) => link ?? []))]).catch(() => null) : null;
  const lacking = new Set(missing);
  return {
    missing: missing ?? [],
    pictures: new Map(parts.flatMap((part, i): [string, Tinted][] => {
      const link = links[i];
      if (store && missing && link && !lacking.has(link)) return [[needKey(part), { address: store.addressOf(link) }]];
      const address = drawings.get(part.number);
      return address ? [[needKey(part), { address, paint: part.colour }]] : [];
    })),
  };
}

export function useTinted(parts: InColour[], catalogue: Catalogue, store: PhotoStore | null, onFault: (error: unknown) => void) {
  const [shown, setShown] = useState(NOTHING);
  const [turn, setTurn] = useState(0);
  const { left, get } = useGettingPhotos(store, () => setTurn((now) => now + 1), onFault);
  const asked = useMemo(() => [...new Set(parts.map(needKey))].join('\n'), [parts]);
  useEffect(() => {
    let isLate = false;
    shownFor(parts, catalogue, store).then((made) => { if (!isLate) setShown(made); }, onFault);
    return () => { isLate = true; };
  }, [asked, catalogue, store, turn]);
  return { ...shown, photosLeft: left, getPhotos: () => { get(shown.missing).catch(onFault); } };
}
