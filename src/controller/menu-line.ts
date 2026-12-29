// The line of menus: one opens with a press, the mouse then goes from one to the other, and so do the arrows.
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';

const linesIn = (box: HTMLElement): HTMLElement[] => [...box.querySelectorAll<HTMLElement>('[role=menu] button')];
const namesIn = (box: HTMLElement): HTMLElement[] => [...box.querySelectorAll<HTMLElement>('[data-menu]')];
/** The one beside, going round. */
const beside = <T>(all: T[], one: T, by: number): T => all[(all.indexOf(one) + by + all.length) % all.length];

export function useMenuLine() {
  const [open, setOpen] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  /** Opened with the keyboard, a menu is entered at once. */
  const enters = useRef(false);
  const show = (id: string | null, byKey = false) => {
    enters.current = byKey;
    setOpen(id);
  };
  useEffect(() => {
    if (open === null || !box.current) return;
    if (enters.current) linesIn(box.current)[0]?.focus();
    const away = (event: Event) => { if (!event.composedPath().includes(box.current!)) setOpen(null); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const leave = () => {
    const name = box.current && namesIn(box.current).find(({ dataset }) => dataset.menu === open);
    setOpen(null);
    name?.focus();
  };
  const onKey = (event: KeyboardEvent<HTMLElement>) => {
    if (!box.current) return;
    const [names, lines, target] = [namesIn(box.current), linesIn(box.current), event.target as HTMLElement];
    const here = names.find((name) => name === target || name.dataset.menu === open) ?? names[0];
    const aside = (by: number) => {
      const next = beside(names, here, by);
      next.focus();
      if (open !== null) show(next.dataset.menu ?? null, true);
    };
    const acts: Record<string, () => void> = {
      Escape: leave,
      ArrowRight: () => aside(1),
      ArrowLeft: () => aside(-1),
      ArrowDown: () => (lines.includes(target) ? beside(lines, target, 1).focus() : show(here.dataset.menu ?? null, true)),
      ArrowUp: () => { if (lines.includes(target)) beside(lines, target, -1).focus(); },
    };
    if (!(event.key in acts)) return;
    event.preventDefault();
    acts[event.key]();
  };
  return { open, box, show, onKey, close: () => setOpen(null) };
}
