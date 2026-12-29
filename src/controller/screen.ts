// What is on the screen and that the project does not hold: the cell one looks at, the open panel, what is searched, light or dark.
import { useEffect, useState } from 'react';
import { choice, choose } from '../browser/choices.ts';
import type { CellPlace } from '../model/plan/held.ts';

export const PANELS = ['summary', 'cell', 'box', 'sets', 'parts', 'rules', 'labels'] as const;
export type Panel = typeof PANELS[number];
export const THEMES = ['asComputer', 'light', 'dark'] as const;

const chosen = <T extends string>(name: string, among: readonly T[], otherwise: T): T =>
  among.find((one) => one === choice(name)) ?? otherwise;

/** A choice that the browser remembers. */
function useKept<T extends string>(name: string, among: readonly T[], otherwise: T) {
  const [value, setValue] = useState(() => chosen(name, among, otherwise));
  return [value, (next: T) => {
    setValue(next);
    choose(name, next);
  }] as const;
}

export function useScreen() {
  const [place, setPlace] = useState<CellPlace | null>(null);
  const [panel, setPanel] = useKept('panel', PANELS, 'summary');
  const [isFolded, setFolded] = useState(false);
  const [query, setQuery] = useState('');
  const [theme, setTheme] = useKept('theme', THEMES, 'asComputer');
  const [empty, setEmpty] = useKept('empty', ['shown', 'hidden'], 'shown');
  useEffect(() => {
    document.documentElement.dataset.yobrixTheme = theme;
  }, [theme]);
  const open = (next: Panel) => {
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
