// What is on the screen and that the project does not hold: the cell one looks at, the open panel, what is searched, light or dark.
import { useEffect, useState } from 'react';
import { choice, choose } from '../browser/choices.ts';
import type { CellPlace } from '../model/plan/held.ts';
import type { Around } from './desk.ts';

export const PANELS = ['colours', 'summary', 'cell', 'box', 'sets', 'parts', 'rules', 'labels', 'assistant'] as const;
export type Panel = typeof PANELS[number];
export const THEMES = ['asComputer', 'light', 'dark'] as const;
export type Theme = typeof THEMES[number];

const chosen = <T extends string>(name: string, among: readonly T[], otherwise: T): T =>
  among.find((one) => one === choice(name)) ?? otherwise;

/** A choice that the browser remembers, unless the page belongs to someone else: nothing is left there. */
function useKept<T extends string>(isOurs: boolean, name: string, among: readonly T[], otherwise: T) {
  const [value, setValue] = useState(() => (isOurs ? chosen(name, among, otherwise) : otherwise));
  return [value, (next: T) => {
    setValue(next);
    if (isOurs) choose(name, next);
  }] as const;
}

export function useScreen({ zones: { files }, root, theme: given }: Around, panels: readonly Panel[]) {
  const [place, setPlace] = useState<CellPlace | null>(null);
  const [last, setPanel] = useKept(files, 'panel', PANELS, 'summary');
  const panel = panels.includes(last) ? last : panels[0];
  const [isFolded, setFolded] = useState(false);
  const [query, setQuery] = useState('');
  const [chosenTheme, setTheme] = useKept(files, 'theme', THEMES, 'asComputer');
  const theme = given ?? chosenTheme;
  const [empty, setEmpty] = useKept(files, 'empty', ['shown', 'hidden'], 'shown');
  useEffect(() => {
    root.dataset.yobrixTheme = theme;
  }, [root, theme]);
  const open = (next: Panel) => {
    if (!panels.includes(next)) return;
    setPanel(next);
    setFolded(false);
  };
  return {
    place, panel, isFolded, setFolded, query, setQuery, theme, setTheme, open,
    showsEmpty: empty === 'shown',
    showEmpty: (shown: boolean) => setEmpty(shown ? 'shown' : 'hidden'),
    /** Looks at a cell: what is in it is told below. */
    look: (next: CellPlace | null) => {
      setPlace(next);
      if (next) open('cell');
    },
  };
}
