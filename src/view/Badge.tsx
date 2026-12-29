// What tells a box from another at a glance: its colour, its symbol and its code.
import type { CSSProperties } from 'react';
import type { Mark } from '../model/containers/marks.ts';
import { SYMBOL_DRAWINGS } from './look/drawings.ts';
import { coloursOf } from './look/mark-colours.ts';

/** The colours of a box, for the style of what is drawn in them. */
export function markStyle(mark: Mark | undefined): CSSProperties | undefined {
  const colours = coloursOf(mark);
  return colours ? { '--mark': colours.ground, '--mark-ink': colours.ink, '--mark-edge': colours.edge } as CSSProperties : undefined;
}

export const Badge = ({ mark, code }: { mark: Mark | undefined; code: string }) => (
  <span className="badge" style={markStyle(mark)}>
    {mark?.symbol && <svg viewBox="0 0 48 48" fill="currentColor" fillRule="evenodd" aria-hidden><path d={SYMBOL_DRAWINGS[mark.symbol]} /></svg>}
    {code && <b>{code}</b>}
  </span>
);
