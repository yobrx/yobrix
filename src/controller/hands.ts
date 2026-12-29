// What is moved by hand from a cell to another: with the mouse, or by a list of cells for a finger and the keyboard.
import { useRef, useState } from 'react';
import type { Key, Say } from '../i18n/words.ts';
import { type CellPlace, placeKey } from '../model/plan/held.ts';
import { type Moved, movedParts, putAway, swapped } from '../model/project/moves.ts';
import type { Work } from './work.ts';

/** `parts`: some of what the cell holds; without them, all of it. */
export interface Carried {
  from: CellPlace;
  parts?: string[];
}

export function useHands({ project, plan, change }: Work, say: Say, tell: (text: string, isFault?: boolean) => void) {
  const carried = useRef<Carried | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const settle = (moved: Moved, done: Key) => {
    if ('refused' in moved) return tell(say(`tell.${moved.refused}`), true);
    if (moved.project === project) return;
    change(() => moved.project);
    tell(moved.left ? say('tell.movedSome', { left: moved.left }) : say(done), moved.left > 0);
  };
  const bring = ({ from, parts }: Carried, to: CellPlace) =>
    (parts ? settle(movedParts(project, plan, { from, to, parts }), 'tell.moved') : settle(swapped(project, plan, from, to), 'tell.swapped'));
  return {
    bring,
    /** The key of the cell that would receive what is carried. */
    over,
    carry: (what: Carried | null) => {
      carried.current = what;
      setOver(null);
    },
    /** Whether something is carried over this cell, that it may receive. */
    pass: (to: CellPlace): boolean => {
      const from = carried.current?.from;
      if (!from || placeKey(from) === placeKey(to)) return false;
      setOver(placeKey(to));
      return true;
    },
    leave: () => setOver(null),
    drop: (to: CellPlace) => {
      if (carried.current) bring(carried.current, to);
      carried.current = null;
      setOver(null);
    },
    putAway: (place: CellPlace, isDone: boolean) => change((now) => putAway(now, plan, place, isDone)),
  };
}
