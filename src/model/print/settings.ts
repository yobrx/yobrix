// What a person wants on their labels, and on which faces. The project holds what they chose, and nothing else.
import type { Container } from '../containers/containers.ts';
import { FACES, type Face, missingFor } from './faces.ts';

/** What a label shows: the name of what is there, its pieces, or both. */
export const CONTENTS = ['title', 'pieces', 'both'] as const;
export type FaceContent = typeof CONTENTS[number];
export type Faces = Partial<Record<Face, FaceContent>>;

/** The sheets, upright, in millimetres. */
export const PAPERS = { A4: { width: 210, height: 297 }, A3: { width: 297, height: 420 } } as const;
export type Paper = keyof typeof PAPERS;

/** What is on or off. */
export const SWITCHES = {
  withBadge: true, withName: true, withNumbers: true, withQuantities: false, withVariants: false, withBuilt: true, withPlan: true,
  withBoxes: true, withEmpty: false, withPhotos: false, onePerPage: false,
};
export type Switch = keyof typeof SWITCHES;

export interface LabelSettings extends Record<Switch, boolean> {
  paper: Paper;
  /** Around each sheet, in millimetres. */
  margin: number;
  /** Left on each side of a label that slides inside, in millimetres. */
  play: number;
  /** By container. */
  faces: Record<string, Faces>;
}
export const MOST_MARGIN = 30;
export const MOST_PLAY = 10;

const DEFAULTS: LabelSettings = { ...SWITCHES, paper: 'A4', margin: 8, play: 1, faces: {} };
const FLOOR_ONLY: Faces = { floor: 'both' };

export const settingsOf = (chosen: Partial<LabelSettings> | undefined): LabelSettings => ({ ...DEFAULTS, ...chosen });
/** The bottom of each cell, as long as nothing else was chosen. */
export const facesOf = ({ faces }: Pick<LabelSettings, 'faces'>, container: string): Faces => faces[container] ?? FLOOR_ONLY;

export const PRESETS = ['simple', 'everywhere', 'all', 'none'] as const;
/** The faces of a ready choice, among those whose size is known. */
export function presetOf(preset: typeof PRESETS[number], container: Pick<Container, 'top' | 'inside' | 'cells'>): Faces {
  const known = FACES.filter((face) => !missingFor(face, container));
  const chosen: Faces = {
    simple: FLOOR_ONLY,
    everywhere: {
      top: 'both', front: 'title', left: 'title', right: 'title', ...(!container.top || container.cells > 1 ? FLOOR_ONLY : {}),
    } as Faces,
    all: Object.fromEntries(FACES.map((face) => [face, 'both'])),
    none: {},
  }[preset];
  return Object.fromEntries(known.filter((face) => chosen[face]).map((face) => [face, chosen[face]]));
}
