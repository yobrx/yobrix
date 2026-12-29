// Reads what a person chose for their labels: see `print/settings.ts`.
import { FACES } from '../print/faces.ts';
import { CONTENTS, type Faces, type LabelSettings, MOST_MARGIN, MOST_PLAY, SWITCHES, type Switch } from '../print/settings.ts';
import type { Reader } from './reader.ts';

function facesOf(reader: Reader): Faces {
  const faces: Faces = {};
  for (const face of FACES) if (reader.has(face)) faces[face] = reader.oneOf(face, [...CONTENTS]);
  return faces;
}

export function labelSettingsOf(reader: Reader): Partial<LabelSettings> {
  const chosen: Partial<LabelSettings> = {};
  for (const name of Object.keys(SWITCHES) as Switch[]) if (reader.has(name)) chosen[name] = reader.truth(name);
  if (reader.has('paper')) chosen.paper = reader.oneOf('paper', ['A4', 'A3']);
  if (reader.has('margin')) chosen.margin = reader.number('margin', 0, MOST_MARGIN);
  if (reader.has('play')) chosen.play = reader.number('play', 0, MOST_PLAY);
  const faces = reader.maybe('faces');
  if (faces) chosen.faces = Object.fromEntries(faces.names().map((container) => [container, facesOf(faces.inner(container))]));
  return chosen;
}
