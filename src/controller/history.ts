// What "Undo" goes back to: the states a project went through.
const STEPS = 100;

export interface History<T> {
  past: T[];
  now: T;
  future: T[];
  /** What is being changed, letter by letter or notch by notch: it makes one step. */
  gesture?: string;
}

export const historyOf = <T>(now: T): History<T> => ({ past: [], now, future: [] });

export function changed<T>(history: History<T>, now: T, gesture?: string): History<T> {
  if (now === history.now) return history;
  const goesOn = gesture !== undefined && gesture === history.gesture;
  return { past: goesOn ? history.past : [...history.past.slice(1 - STEPS), history.now], now, future: [], gesture };
}

export function undone<T>({ past, now, future }: History<T>): History<T> {
  const before = past.at(-1);
  return before === undefined ? { past, now, future } : { past: past.slice(0, -1), now: before, future: [now, ...future] };
}

export function redone<T>({ past, now, future }: History<T>): History<T> {
  const [next, ...left] = future;
  return next === undefined ? { past, now, future } : { past: [...past, now], now: next, future: left };
}
