// What is printed: the labels, or one of the lists. All that it needs is read once one asks for it.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Contents } from '../model/print/contents.ts';
import { labelSheets } from '../model/print/labels.ts';
import { type ListLine, type SetList, listBySet, readLines } from '../model/print/lists.ts';
import { settingsOf } from '../model/print/settings.ts';
import { drawnLabel, faultsOf } from '../told/drawn.ts';
import type { Around } from './desk.ts';
import { photosHere, useGettingPhotos } from './photos.ts';
import type { Work } from './work.ts';

export const PRINTS = ['labels', 'boxes', 'byNumber', 'bySet', 'byPlace', 'inPictures', 'tree', 'colours'] as const;
export type Print = typeof PRINTS[number];
/** What there is to print: children have a label with the colours of each box, and the others all the rest. */
export const printsFor = (isForKids: boolean): Print[] => PRINTS.filter((one) => (one === 'colours') === isForKids);

export interface Ready {
  contents: Contents;
  lines: ListLine[];
  sets: SetList[];
  /** The address of the picture of each part: its photo when it is wanted and here, else its drawing. */
  pictures: Map<string, string>;
  /** The photos that are wanted, and not here. */
  photosMissing: string[];
}

type Means = Pick<Around, 'photos' | 'say'> & { onFault: (error: unknown) => void };

async function readied(shown: Print, work: Work, { photos: store, say, onFault }: Means): Promise<Ready> {
  const { project, catalogue } = work;
  const listed = await readLines(work, catalogue);
  const [drawings, sets, photos] = await Promise.all([
    catalogue.pictures(listed.lines.map(({ part }) => part)),
    shown === 'bySet' ? listBySet(project.sets, listed.lines, catalogue) : [],
    store && project.labels?.withPhotos ? photosHere(work, store, say).catch(onFault) : null,
  ]);
  return { ...listed, sets, pictures: new Map([...drawings, ...photos?.addresses ?? []]), photosMissing: photos?.missing ?? [] };
}

export function usePrinting(work: Work, around: Pick<Around, 'print' | 'opens' | 'photos' | 'say'>, onFault: (error: unknown) => void) {
  const { project, plan, collection } = work;
  const [shown, show] = useState<Print | null>(around.opens ?? null);
  const paper = useRef<HTMLDivElement>(null);
  /** The kind of box whose labels are wanted; null for all of them. */
  const [only, setOnly] = useState<string | null>(null);
  /** The labels of the boxes: those of their cells too. */
  const [withCells, setWithCells] = useState(false);
  const [ready, setReady] = useState<Ready | null>(null);
  /** Goes up when photos came: what is shown is read again. */
  const [turn, setTurn] = useState(0);
  const photos = useGettingPhotos(around.photos ?? null, () => setTurn((now) => now + 1), onFault);
  useEffect(() => {
    setReady(null);
    if (!shown) return undefined;
    let isLate = false;
    readied(shown, work, { ...around, onFault }).then((made) => { if (!isLate) setReady(made); }, (error: unknown) => {
      onFault(error);
      show(null);
    });
    return () => { isLate = true; };
  }, [shown, project, plan, collection, turn]);
  const settings = useMemo(() => settingsOf(project.labels), [project.labels]);
  const sheets = useMemo(() => {
    if (!ready || shown !== 'labels') return [];
    return labelSheets(plan, ready.contents.filled, project.containers, settings, only)
      .map((sheet) => ({ ...sheet, laid: sheet.laid.map((one) => ({ ...one, drawn: drawnLabel(one.label, settings, around.say) })) }));
  }, [ready, shown, only, project.containers, plan, settings, around.say]);
  const faults = sheets.flatMap(({ laid }) => laid.map(({ drawn }) => faultsOf(drawn, settings)));
  return {
    shown, show, paper, only, setOnly, withCells, setWithCells, ready, settings, sheets,
    print: async () => {
      const { current } = paper;
      if (!ready || !current) return;
      // A photo still on its way would leave a hole on the paper.
      await Promise.allSettled([...current.querySelectorAll('img')].map((image) => image.decode()));
      around.print(current);
    },
    photosLeft: photos.left,
    getPhotos: () => photos.get(ready?.photosMissing ?? []),
    count: faults.length,
    tooFull: faults.filter(({ isTooFull }) => isTooFull).length,
    withoutNumbers: faults.filter(({ lacksNumbers }) => lacksNumbers).length,
  };
}
export type PrintedSheet = ReturnType<typeof usePrinting>['sheets'][number];
