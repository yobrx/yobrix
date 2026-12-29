// All that the page works with, for whatever is drawn in it.
import { createContext, useContext, useMemo } from 'react';
import type { Language, Say } from '../i18n/words.ts';
import type { Catalogue } from '../model/catalogue/catalogue.ts';
import { withContainer, withoutContainer } from '../model/project/changes.ts';
import { madeAnew } from '../model/project/moves.ts';
import type { Project } from '../model/project/project.ts';
import { useFiles } from './files.ts';
import { findCells, findParts } from './found.ts';
import { useHands } from './hands.ts';
import { useMessages, whyOf } from './messages.ts';
import { usePrinting } from './printing.ts';
import { useScreen } from './screen.ts';
import { useWork } from './work.ts';

export interface Around {
  say: Say;
  language: Language;
  setLanguage: (language: Language) => void;
  /** Asks for the files of another catalogue. */
  askCatalogue: () => void;
}

const NEW_BOX = { count: 1, cells: 1, litres: 5, inside: null };

export type Desk = ReturnType<typeof useMadeDesk>;
export function useMadeDesk(first: Project, catalogue: Catalogue, around: Around) {
  const { say } = around;
  const { message, tell } = useMessages();
  const onFault = (error: unknown) => tell(say('tell.fault', { why: whyOf(error) }), true);
  const work = useWork(first, catalogue, onFault);
  const printing = usePrinting(work, onFault);
  const screen = useScreen();
  const hands = useHands(work, say, tell);
  const files = useFiles(work, say, tell);
  const { project, collection, plan, change } = work;
  const { query, place } = screen;
  const found = useMemo(() => {
    if (!query.trim()) return null;
    const parts = findParts(collection.parts, query);
    return { parts, cells: findCells(plan, parts, project.containers, query) };
  }, [query, collection, plan, project.containers]);
  const container = project.containers.find(({ id }) => id === place?.container) ?? null;
  return {
    ...around, ...work, printing, screen, hands, files, message, tell, found,
    /** The box one looks at. */
    box: container && place && place.unit <= container.count ? { container, unit: place.unit } : null,
    addBox: () => {
      const next = withContainer(project, { name: say('box.new'), ...NEW_BOX });
      change(() => next);
      screen.look({ container: next.containers[next.containers.length - 1].id, unit: 1, cell: 1 });
      screen.open('box');
    },
    removeBox: () => {
      if (!container || !window.confirm(say('ask.removeBox', { name: container.name }))) return;
      change((now) => withoutContainer(now, container.id));
      screen.look(null);
    },
    makeAnew: () => change(madeAnew),
  };
}

const Shared = createContext<Desk | null>(null);
export const DeskShared = Shared.Provider;
export function useDesk(): Desk {
  const desk = useContext(Shared);
  if (!desk) throw new Error('There is no desk around this.');
  return desk;
}
