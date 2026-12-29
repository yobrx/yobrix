// The keys of the menus, wherever one is in the page.
import { useEffect, useRef } from 'react';
import type { Line } from './menus.ts';

const isMac = (): boolean => /Mac|iPhone|iPad/.test(navigator.platform);

/** The keys of an event, as a menu writes them: `mod` is ⌘ on a Mac and Ctrl elsewhere. */
export function keysOf({ key, metaKey, ctrlKey, shiftKey }: Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'shiftKey'>, mac: boolean): string {
  const mod = mac ? metaKey : ctrlKey;
  return `${mod ? 'mod+' : ''}${mod && shiftKey ? 'shift+' : ''}${key.toLowerCase()}`;
}

/** As a person reads them. */
export function keysTold(keys: string, mac = isMac()): string {
  const said = keys.split('+').map((key) => ({ mod: mac ? '⌘' : 'Ctrl', shift: mac ? '⇧' : 'Shift' })[key] ?? key.toUpperCase());
  return mac ? said.toSorted((a, b) => Number(b === '⇧') - Number(a === '⇧')).join('') : said.join('+');
}

const fieldOf = (target: EventTarget | null): HTMLElement | null =>
  (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) ? target : null);

/** `root`: where they are heard. */
export function useShortcuts(lines: Line[], root: HTMLElement): void {
  const live = useRef(lines);
  live.current = lines;
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      const keys = keysOf(event, isMac());
      // In a field, "Undo" is that of what one types there, and a letter is a letter.
      const field = fieldOf(event.target);
      if (field && (!keys.startsWith('mod+') || /z$/.test(keys))) return;
      const lineNow = () => live.current.find((one) => one.keys === keys);
      if (!lineNow()) return;
      event.preventDefault();
      // What one is typing counts first: a name is saved with the rest.
      field?.blur();
      setTimeout(() => {
        const line = lineNow();
        if (line && !line.off) line.run();
      });
    };
    root.addEventListener('keydown', press);
    return () => root.removeEventListener('keydown', press);
  }, [root]);
}
