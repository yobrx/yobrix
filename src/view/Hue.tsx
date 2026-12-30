// A colour as a child knows it: a brick, and its name for whoever does not tell the colours apart.
import type { CSSProperties } from 'react';
import { useDesk } from '../controller/desk.ts';
import type { PartColour } from '../model/colours/colours.ts';
import { STEPS, starsOf } from '../model/colours/play.ts';
import { SYMBOL_DRAWINGS } from './look/drawings.ts';
import { PART_HUES } from './look/part-colours.ts';

export function Hue({ of, isBare }: { of: PartColour; isBare?: boolean }) {
  const { say } = useDesk();
  const { ground, edge } = PART_HUES[of];
  const name = say(`hue.${of}`);
  return (
    <span className="hue" style={{ '--hue': ground, '--hue-edge': edge } as CSSProperties}>
      <svg viewBox="2 5 44 40" strokeDasharray={of === 'clear' ? '4 2.5' : undefined} role={isBare ? 'img' : undefined} aria-label={isBare ? name : undefined}
        aria-hidden={!isBare}><path d={SYMBOL_DRAWINGS.brick} /></svg>
      {!isBare && <span>{name}</span>}
    </span>
  );
}

const Star = ({ isWon }: { isWon: boolean }) => (
  <svg viewBox="0 0 48 48" className={`star${isWon ? ' won' : ''}`} aria-hidden><path d={SYMBOL_DRAWINGS.star} /></svg>
);

/** The stars of a colour, those that are left to win too. */
export function Stars({ of }: { of: PartColour }) {
  const { say, project } = useDesk();
  const won = starsOf(project, of);
  return (
    <span className="stars" role="img" aria-label={say('kids.stars', { won, all: STEPS.length })}>
      {STEPS.map((step, i) => <Star key={step} isWon={i < won} />)}
    </span>
  );
}
export const OneStar = () => <Star isWon />;
