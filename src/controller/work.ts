// The project at work: its history, the parts of its sets, and the plan that follows from them.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Catalogue } from '../model/catalogue/catalogue.ts';
import { type Collection, partsOfSets } from '../model/parts/parts.ts';
import { itemsOf } from '../model/plan/items.ts';
import { makePlan } from '../model/plan/plan.ts';
import type { Project } from '../model/project/project.ts';
import { type History, changed, historyOf, redone, undone } from './history.ts';

const NOTHING: Collection = { parts: [], unknown: [] };

/** The parts of the sets. Those of before stay on show until the others are read. */
function useCollection({ sets }: Project, catalogue: Catalogue, onFault: (error: unknown) => void): Collection {
  const [collection, setCollection] = useState(NOTHING);
  useEffect(() => {
    let isLate = false;
    partsOfSets(sets, catalogue).then((read) => { if (!isLate) setCollection(read); }, onFault);
    return () => { isLate = true; };
  }, [sets, catalogue]);
  return collection;
}

export type Work = ReturnType<typeof useWork>;
/** `onFault`: a file of the catalogue could not be read. */
export function useWork(first: Project, catalogue: Catalogue, onFault: (error: unknown) => void) {
  const [history, setHistory] = useState(() => historyOf(first));
  const live = useRef(history);
  const put = useCallback((next: History<Project>) => {
    live.current = next;
    setHistory(next);
  }, []);
  const { now: project, past, future } = history;
  const collection = useCollection(project, catalogue, onFault);
  const items = useMemo(() => itemsOf(collection.parts, project.grouping), [collection, project.grouping]);
  const { containers, fill, rules, families, held } = project;
  const plan = useMemo(() => makePlan(items, { containers, fill, rules, families, held }),
    [items, containers, fill, rules, families, held]);
  return {
    project, collection, plan, catalogue,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    /** `gesture`: what is typed or slid under one name is one step of the history. */
    change: (make: (project: Project) => Project, gesture?: string) => put(changed(live.current, make(live.current.now), gesture)),
    undo: () => put(undone(live.current)),
    redo: () => put(redone(live.current)),
    /** Another project takes the place of this one: there is nothing to undo. */
    replace: (other: Project) => put(historyOf(other)),
  };
}
