// What is printed: the labels, or one of the lists. All that it needs is read once one asks for it.
import { useEffect, useMemo, useState } from 'react';
import { partsOfSets } from '../model/parts/parts.ts';
import { type Contents, contentsOf } from '../model/print/contents.ts';
import { labelSheets } from '../model/print/labels.ts';
import { type ListLine, type SetList, listByNumber, listBySet } from '../model/print/lists.ts';
import { settingsOf } from '../model/print/settings.ts';
import { drawnLabel, faultsOf } from '../told/drawn.ts';
import type { Work } from './work.ts';

export const PRINTS = ['labels', 'byNumber', 'bySet', 'byPlace'] as const;
export type Print = typeof PRINTS[number];

export interface Ready {
  contents: Contents;
  lines: ListLine[];
  sets: SetList[];
  /** The address of the picture of each part. */
  pictures: Map<string, string>;
}

async function readied(shown: Print, { project, plan, collection, catalogue }: Work): Promise<Ready> {
  const { parts } = await partsOfSets(project.sets.map((set) => ({ ...set, isBuilt: false })), catalogue);
  const contents = contentsOf(plan, project.rules, collection.parts, parts);
  const lines = listByNumber(contents, plan);
  const [pictures, sets] = await Promise.all([
    catalogue.pictures(parts.map(({ number }) => number)),
    shown === 'bySet' ? listBySet(project.sets, lines, catalogue) : [],
  ]);
  return { contents, lines, sets, pictures };
}

export function usePrinting(work: Work, onFault: (error: unknown) => void) {
  const { project, plan, collection } = work;
  const [shown, show] = useState<Print | null>(null);
  /** The kind of box whose labels are wanted; null for all of them. */
  const [only, setOnly] = useState<string | null>(null);
  const [ready, setReady] = useState<Ready | null>(null);
  useEffect(() => {
    setReady(null);
    if (!shown) return undefined;
    let isLate = false;
    readied(shown, work).then((made) => { if (!isLate) setReady(made); }, (error: unknown) => {
      onFault(error);
      show(null);
    });
    return () => { isLate = true; };
  }, [shown, project, plan, collection]);
  const settings = useMemo(() => settingsOf(project.labels), [project.labels]);
  const sheets = useMemo(() => {
    if (!ready || shown !== 'labels') return [];
    const containers = project.containers.filter(({ id }) => !only || id === only);
    return labelSheets(plan, ready.contents.filled, containers, settings)
      .map((sheet) => ({ ...sheet, laid: sheet.laid.map((one) => ({ ...one, drawn: drawnLabel(one.label, settings) })) }));
  }, [ready, shown, only, project.containers, plan, settings]);
  const faults = sheets.flatMap(({ laid }) => laid.map(({ drawn }) => faultsOf(drawn, settings)));
  return {
    shown, show, only, setOnly, ready, settings, sheets,
    count: faults.length,
    tooFull: faults.filter(({ isTooFull }) => isTooFull).length,
    withoutNumbers: faults.filter(({ lacksNumbers }) => lacksNumbers).length,
  };
}
export type PrintedSheet = ReturnType<typeof usePrinting>['sheets'][number];
