// The menus, as those of any application: what each line is called, what it does, and its keys.
import type { Key } from '../i18n/words.ts';
import type { Desk } from './desk.ts';
import { printsFor } from './printing.ts';
import { THEMES } from './screen.ts';
import { MODES } from '../model/project/project.ts';

export interface Line {
  id: string;
  label: string;
  run: () => void;
  /** As `Shortcut` reads them: `mod+shift+z`. */
  keys?: string;
  off?: boolean;
  /** On or not, for what stays so. */
  on?: boolean;
}
export interface Menu {
  id: string;
  label: string;
  /** Groups, with a line between them. */
  groups: Line[][];
}

const LANGUAGES = { en: 'English', fr: 'Français' } as const;

const fileMenu = ({ say, files, printing, zones, isForKids }: Desk): Line[][] => [
  ...(zones.files ? [
    [{ id: 'new', label: say('do.new'), run: files.startAnew }, { id: 'open', label: say('do.open'), run: files.open, keys: 'mod+o' }],
    [{ id: 'save', label: say('do.save'), run: files.save, keys: 'mod+s' }, { id: 'saveAs', label: say('do.saveAs'), run: files.saveAs, keys: 'mod+shift+s' }],
  ] : []),
  printsFor(isForKids).map((one) => ({ id: `print-${one}`, label: say(`print.${one}`), run: () => printing.show(one), keys: one === 'labels' || one === 'colours' ? 'mod+p' : undefined })),
];

const editMenu = ({ say, undo, redo, canUndo, canRedo, isForKids }: Desk, search: () => void): Line[][] => [
  [
    { id: 'undo', label: say('do.undo'), run: undo, keys: 'mod+z', off: !canUndo },
    { id: 'redo', label: say('do.redo'), run: redo, keys: 'mod+shift+z', off: !canRedo },
  ],
  isForKids ? [] : [{ id: 'search', label: say('do.search'), run: search, keys: '/' }],
];

const viewMenu = ({ say, screen, language, setLanguage, theme, zones, project, choose, isForKids, child }: Desk): Line[][] => [
  isForKids ? [{ id: 'kids-screen', label: say('kids.screen'), run: child.close, off: !project.containers.length }] : [],
  zones.panels.map((panel) => ({ id: `panel-${panel}`, label: say(`panel.${panel}`), run: () => screen.open(panel), on: screen.panel === panel && !screen.isFolded })),
  zones.files ? MODES.map((one) => ({ id: one, label: say(`mode.${one}`), run: () => choose(one), on: (project.mode ?? 'collector') === one })) : [],
  isForKids ? [] : [{ id: 'empty', label: say('do.empty'), run: () => screen.showEmpty(!screen.showsEmpty), on: screen.showsEmpty }],
  theme ? [] : THEMES.map((one) => ({ id: one, label: say(`do.${one}`), run: () => screen.setTheme(one), on: screen.theme === one })),
  setLanguage ? (['en', 'fr'] as const).map((one) => ({ id: one, label: LANGUAGES[one], run: () => setLanguage(one), on: language === one })) : [],
];

const boxesMenu = (
  { say, project, screen, box, addBox, removeBox, makeAnew, nameAll, toName, isForKids, zones, table, picking }: Desk,
): Line[][] => [
  [
    ...(isForKids ? [] : [{ id: 'addSet', label: say('do.addSet'), run: () => screen.open('sets') }]),
    { id: 'addBox', label: say('do.addBox'), run: addBox },
    { id: 'removeBox', label: say('do.removeBox'), run: removeBox, off: !box },
  ],
  zones.files && !isForKids ? [
    { id: 'table', label: say('table.tidy'), run: table.show, off: !project.containers.length },
    { id: 'pick', label: say('pick.title'), run: () => picking.show(), off: !project.containers.length },
  ] : [],
  isForKids ? [] : [{ id: 'nameAll', label: say('do.nameAll'), run: nameAll, off: !toName }],
  isForKids ? [] : [{ id: 'anew', label: say('do.anew'), run: makeAnew, off: !project.held?.length }],
];

/** What the keys do while one looks at what is going to be printed: the rest of the page is out of sight, and does not change. */
export const printLines = ({ say, printing }: Desk): Line[] => [
  { id: 'go', label: say('print.go'), run: printing.print, keys: 'mod+p' },
  { id: 'back', label: say('print.back'), run: () => printing.show(null), keys: 'escape' },
];

/** And while one puts a table away. */
export const tidyLines = ({ say, table }: Desk): Line[] => [
  { id: 'next', label: say('tidy.next'), run: table.next, keys: 'arrowright', off: table.isEditing },
  { id: 'back', label: say('tidy.back'), run: table.back, keys: 'arrowleft', off: table.isEditing },
  { id: 'close', label: say('table.close'), run: table.close, keys: 'escape' },
];

/** `search`: goes to the field where one asks for a part. */
export function menusOf(desk: Desk, search: () => void): Menu[] {
  const menu = (id: string, label: Key, groups: Line[][]): Menu =>
    ({ id, label: desk.say(label), groups: groups.filter((lines) => lines.length) });
  return [
    menu('file', 'menu.file', fileMenu(desk)),
    menu('edit', 'menu.edit', editMenu(desk, search)),
    menu('view', 'menu.view', viewMenu(desk)),
    menu('boxes', 'menu.boxes', boxesMenu(desk)),
    ...(desk.askCatalogue ? [menu('help', 'menu.help', [[{ id: 'catalogue', label: desk.say('do.catalogue'), run: desk.askCatalogue }]])] : []),
  ];
}
