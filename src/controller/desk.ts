// All that the page works with, for whatever is drawn in it.
import { createContext, useContext, useMemo, useState } from 'react';
import type { PhotoStore } from '../browser/photos.ts';
import type { SharedFile } from '../browser/shared-file.ts';
import type { Language, Say } from '../i18n/words.ts';
import type { Catalogue } from '../model/catalogue/catalogue.ts';
import { withContainer, withoutContainer } from '../model/project/changes.ts';
import { madeAnew } from '../model/project/moves.ts';
import { type Mode, type Project, inMode, isBlank } from '../model/project/project.ts';
import { namedAfterContent, namesToGive } from '../told/content-names.ts';
import { otherWords } from '../told/other-words.ts';
import { useChild } from './child.ts';
import { useFiles } from './files.ts';
import { foundOf } from './found.ts';
import { useHands } from './hands.ts';
import { useMessages, whyOf } from './messages.ts';
import { type Print, usePrinting } from './printing.ts';
import { type Theme, useScreen } from './screen.ts';
import { useTable } from './table.ts';
import { useWork } from './work.ts';
import { type Zones, panelsFor } from './zones.ts';

export interface Around {
  say: Say;
  language: Language;
  zones: Zones;
  /** What is lit or dark, and where the keys are heard: the whole document, or the part alone. */
  root: HTMLElement;
  /** Those that follow are left out when the page around decides. */
  setLanguage?: (language: Language) => void;
  /** Asks for the files of another catalogue. */
  askCatalogue?: () => void;
  /** The address of the logo. */
  icon?: string;
  /** Set by the page around. */
  theme?: Theme;
  /** Keeps the project at each change. */
  keep: (text: string, project: Project) => Promise<void>;
  /** The file that the page and other programs work on together, when it was opened with one. */
  shared: SharedFile | null;
  /** The photos of the parts, when what serves the page keeps some. */
  photos?: PhotoStore | null;
  /** What is shown first, ready to print. */
  opens?: Print;
  /** Prints what is in the element. */
  print: (paper: HTMLElement) => void;
}

const NEW_BOX = { count: 1, cells: 1, litres: 5, inside: null };

export type Desk = ReturnType<typeof useMadeDesk>;
export function useMadeDesk(first: Project, catalogue: Catalogue, around: Around) {
  const { say } = around;
  const { message, tell } = useMessages();
  const onFault = (error: unknown) => tell(say('tell.fault', { why: whyOf(error) }), true);
  const work = useWork(first, catalogue, onFault);
  const printing = usePrinting(work, around, onFault);
  const { mode } = work.project;
  const zones = useMemo(() => ({ ...around.zones, panels: panelsFor(around.zones, mode) }), [around.zones, mode]);
  const screen = useScreen(around, zones.panels);
  const hands = useHands(work, say, tell);
  const files = useFiles(work, around, tell);
  const { project, collection, plan, change } = work;
  const { query, place } = screen;
  const others = useMemo(() => otherWords(say), [say]);
  const found = useMemo(() => (query.trim() ? foundOf({ project, plan, collection }, catalogue, query, others) : null),
    [query, collection, plan, project, catalogue, others]);
  const toName = useMemo(() => namesToGive(project, plan, say), [project, plan, say]);
  const table = useTable(work, around, others, tell);
  const [picking, setPicking] = useState<{ asked: string | null } | null>(null);
  const isForKids = mode === 'kids' && zones.files;
  const child = useChild(work, around, isForKids);
  const container = project.containers.find(({ id }) => id === place?.container) ?? null;
  return {
    ...around, ...work, zones, printing, screen, hands, files, message, tell, onFault, found, child, table,
    /** The screen to collect the parts of a model; `asked`: the set it opens with. */
    picking: {
      isShown: !!picking, asked: picking?.asked ?? null,
      show: (asked: string | null = null) => setPicking({ asked }),
      close: () => setPicking(null),
    },
    /** The box one looks at. */
    box: container && place && place.unit <= container.count ? { container, unit: place.unit } : null,
    /** For parents, only what one uses every day is shown. */
    isSimple: (mode === 'parents' && zones.files) || isForKids,
    /** Children sort by colour: neither sets nor parts are spoken of. */
    isForKids,
    /** Nobody said yet for whom it is, and there is nothing in it. */
    isUnsaid: !mode && zones.files && isBlank(project),
    choose: (next: Mode) => {
      // Who chose it is a parent, and may have boxes to add.
      if (next === 'kids') child.open();
      change((now) => inMode(now, next));
    },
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
    toName,
    nameAll: () => {
      change((now) => namedAfterContent(now, plan, say));
      tell(say('tell.named', { count: toName }));
    },
  };
}

const Shared = createContext<Desk | null>(null);
export const DeskShared = Shared.Provider;
export function useDesk(): Desk {
  const desk = useContext(Shared);
  if (!desk) throw new Error('There is no desk around this.');
  return desk;
}
