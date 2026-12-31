// The parts of a box that were not seen yet: on a phone, they do not all hold in the width of the screen.
import { useEffect, useRef, useState } from 'react';

/** How long a button that has just changed is not taken for the one before. */
const PAUSE = 600;

/** `place`: where one is; `ids`: what is to see there. */
export function useUnseen(place: string | undefined, ids: number[]) {
  const [seen, setSeen] = useState<ReadonlySet<number>>(new Set());
  const [shown, setShown] = useState<{ id: number } | null>(null);
  const ready = useRef(0);
  const left = ids.filter((id) => !seen.has(id));
  useEffect(() => { ready.current = Date.now() + PAUSE; }, [place, left.length > 0]);
  return {
    count: left.length,
    /** The part to bring on the screen. */
    shown,
    see: (id: number) => setSeen((before) => (before.has(id) ? before : new Set([...before, id]))),
    /** Says whether there was one to show, or whether the press came too early to be meant. */
    showNext: (): boolean => {
      if (left.length) setShown({ id: left[0] });
      return left.length > 0 || Date.now() < ready.current;
    },
  };
}
