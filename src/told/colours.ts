// The colours and the game, in short words that a child hears or reads.
import type { Say } from '../i18n/words.ts';
import { type ColourBox, type Coloured, colourBoxesOf } from '../model/colours/boxes.ts';
import type { PartColour } from '../model/colours/colours.ts';
import { type Challenge, PIECES } from '../model/colours/play.ts';
import { unitLabel } from './labels.ts';

/** What is written on the box: its code, else its name. */
export function boxCalled({ container, unit }: Pick<ColourBox, 'container' | 'unit'>): string {
  const { code, name } = unitLabel(container, unit);
  return code || name;
}

const coloursNamed = (colours: PartColour[], say: Say): string => colours.map((one) => say(`hue.${one}`)).join(', ');

export function challengeTold({ colour, step, boxes }: Challenge, say: Say): { what: string; where: string } {
  const pieces = say(`hue.pieces.${colour}`);
  return {
    what: step === 'last' ? say('kids.last', { pieces }) : say(`kids.${step}`, { count: PIECES[step], pieces }),
    where: say('kids.where', { box: boxes.map(boxCalled).join(say('kids.or')) }),
  };
}

export const colourBoxesTold = (project: Coloured, say: Say): string[] =>
  colourBoxesOf(project).filter(({ colours }) => colours.length).map((box) => `${boxCalled(box)} : ${coloursNamed(box.colours, say)}`);
