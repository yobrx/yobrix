// The game of a child who puts the bricks away: a small thing to do, a star, and the next one. Nothing is timed, and nothing is lost.
import type { UnitPlace } from '../containers/containers.ts';
import { type ColourBox, type Coloured, colourBoxesOf, roomOf } from './boxes.ts';
import { type ByColour, PART_COLOURS, type PartColour } from './colours.ts';

/** From one star to the next: a few pieces, more of them, then all that is left. */
export const STEPS = ['few', 'more', 'last'] as const;
export const PIECES = { few: 5, more: 10 } as const;
/** How many stars there are to win for all the colours. */
export const ALL_STARS = STEPS.length * PART_COLOURS.length;

export interface Play {
  stars: ByColour<number>;
  /** How many times all was put away. */
  cups: number;
}
export interface Playing extends Coloured {
  play?: Play;
}
export interface Challenge {
  colour: PartColour;
  step: typeof STEPS[number];
  /** Where it goes: several when the colour has more than one. */
  boxes: ColourBox[];
}

export const starsOf = ({ play }: Playing, colour: PartColour): number => play?.stars[colour] ?? 0;
export const starsWon = (playing: Playing): number => PART_COLOURS.reduce((sum, one) => sum + starsOf(playing, one), 0);

/** What to do next. `skipped`: how many were passed over. Null once all is put away, or when there is no box. */
export function challengeOf(playing: Playing, skipped = 0): Challenge | null {
  const boxes = colourBoxesOf(playing);
  const left = PART_COLOURS.filter((one) => starsOf(playing, one) < STEPS.length).sort((a, b) => starsOf(playing, a) - starsOf(playing, b));
  const colour = left.length ? left[skipped % left.length] : null;
  const where = colour ? boxes.filter(({ colours }) => colours.includes(colour)) : [];
  return colour && where.length ? { colour, step: STEPS[starsOf(playing, colour)], boxes: where } : null;
}

/** The largest box of the colour: with several, it is the one it was given first. */
export const mainBoxOf = (project: Coloured, colour: PartColour): ColourBox | undefined =>
  colourBoxesOf(project).filter(({ colours }) => colours.includes(colour)).sort((a, b) => roomOf(b) - roomOf(a))[0];

/** The colours stay in the box where they are. */
function heldIn<T extends Playing>(project: T, colours: readonly PartColour[]): T {
  const places = colours.flatMap((one) => {
    const box = mainBoxOf(project, one);
    return box ? [[one, { container: box.container.id, unit: box.unit }] as const] : [];
  });
  return { ...project, colourBoxes: { ...project.colourBoxes, ...Object.fromEntries(places) } };
}

/** The colour goes there from now on, and no other moves. */
export function withColourIn<T extends Playing>(project: T, colour: PartColour, { container, unit }: UnitPlace): T {
  const held = heldIn(project, PART_COLOURS);
  return { ...held, colourBoxes: { ...held.colourBoxes, [colour]: { container, unit } } };
}

/** One more star for this colour. What is in a box for real stays there, whatever boxes come later. */
export function withStar<T extends Playing>(project: T, colour: PartColour): T {
  const box = mainBoxOf(project, colour);
  const stars = starsOf(project, colour);
  if (!box || stars >= STEPS.length) return project;
  const play = { stars: { ...project.play?.stars, [colour]: stars + 1 }, cups: project.play?.cups ?? 0 };
  return { ...heldIn(project, box.colours), play };
}

/** The stars start from none again. A cup is kept for each time all of them were won. */
export function playedAgain<T extends Playing>(project: T): T {
  const cups = (project.play?.cups ?? 0) + (starsWon(project) === ALL_STARS ? 1 : 0);
  return { ...project, play: { stars: {}, cups } };
}
