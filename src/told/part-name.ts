// A short name for a part, in the language of a person: "Plate 1×2", "Slope 2×1". The catalogue is in English: only what is recognised is
// said in other words, its kind, its size and one detail. The rest keeps the name of the catalogue, without what is between brackets.
import type { Key, Say } from '../i18n/words.ts';

/** How a name starts, the most precise first. */
const KINDS: [string, Key][] = [
  ['Brick Sloped Inverted', 'name.slopeInverted'], ['Brick Sloped', 'name.slope'], ['Brick Curved', 'name.curve'],
  ['Brick Round Corner', 'name.brickRound'], ['Brick Round', 'name.brickRound'],
  ['Brick Special', 'name.brickSpecial'], ['Brick Wedged, Sloped', 'name.wedge'], ['Brick Wedged', 'name.wedge'],
  ['Plate Round Corner', 'name.plateRound'], ['Plate Round', 'name.plateRound'], ['Plate Special', 'name.plateSpecial'],
  ['Wedge Plate', 'name.wedgePlate'], ['Tile Special Round', 'name.tileRound'], ['Tile Round', 'name.tileRound'], ['Tile Special', 'name.tileSpecial'],
  ['Technic Brick', 'name.technicBrick'], ['Bracket', 'name.bracket'], ['Panel', 'name.panel'], ['Plate', 'name.plate'], ['Brick', 'name.brick'],
  ['Tile', 'name.tile'], ['Cone', 'name.cone'],
];
/** Parts whose name has no size. */
const PLAIN: [string, Key][] = [['Plant, Flower', 'name.flower'], ['Technic Pin with Friction', 'name.pin']];
/** What the end of a name tells. Only the first is said: the name has to hold on a small label. */
const DETAILS: [RegExp, Key][] = [
  [/\bJumper\b|Center Stud/, 'name.jumper'], [/Headlight/, 'name.headlight'], [/Studs? [Oo]n (\d|One|Side)|Side Stud/, 'name.sideStud'],
  [/\bClip\b/, 'name.clip'], [/\bHandle\b/, 'name.handle'], [/\bGrille\b/, 'name.grille'], [/Masonry/, 'name.masonry'], [/Palisade/, 'name.log'],
  [/Door Rail/, 'name.rail'], [/Hollow Bar/, 'name.bar'], [/^with Open Stud/, 'name.openStud'], [/^with Solid Stud/, 'name.solidStud'],
  [/Corner/, 'name.corner'], [/Half Circle/, 'name.half'], [/Quarter/, 'name.quarter'], [/Inverted$/, 'name.inverted'], [/\bLeft\b/, 'name.left'],
  [/\bRight\b/, 'name.right'],
];
/** What is special about it is the detail: one of the two is enough. */
const SPECIAL: Partial<Record<Key, Key>> = {
  'name.plateSpecial': 'name.plate', 'name.brickSpecial': 'name.brick', 'name.tileSpecial': 'name.tile',
};
/** An angle, the size, then the rest. */
const SIZED = /^ (?:\d+° )?(\d+(?: x \d+(?: \d\/\d|\/\d)?)+(?: - \d+ x \d+)?)(.*)$/;

export function partName(name: string, say: Say): string {
  const plain = name.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  const known = PLAIN.find(([start]) => plain.startsWith(start));
  if (known) return say(known[1]);
  for (const [start, kind] of KINDS) {
    const [, size, rest] = (plain.startsWith(start) && SIZED.exec(plain.slice(start.length))) || [];
    if (!size) continue;
    const end = `${rest.trim()}${name.includes('Jumper') ? ' Jumper' : ''}`;
    const detail = DETAILS.find(([pattern]) => pattern.test(end))?.[1];
    // Neither the angle nor a height of 2/3: it is read at a glance.
    const short = size.replace(/ x 2\/3| - .*$/, '').replaceAll(' x ', '×');
    return [say((detail && SPECIAL[kind]) ?? kind), short, ...(detail ? [say(detail)] : [])].join(' ');
  }
  return plain;
}
