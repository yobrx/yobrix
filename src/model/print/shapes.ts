// What a person sees of a part with nothing but the part in their hands: its shape, and its size in studs. The decision tree asks for them.
import { isAboutFigures } from '../plan/figures.ts';

/** What the first questions are about. */
export type Kind = 'plates' | 'tiles' | 'bricks' | 'slopes' | 'technic' | 'vehicles' | 'figures' | 'things' | 'windows' | 'hinges' | 'nature' | 'misc';

/** A shape, the categories it is in, and what the names of its parts have. The first that suits a part is its own. */
type Known = [shape: string, kind: Kind, categories: string[], name?: RegExp];
const KNOWN = [
  ['vehicleOther', 'vehicles', ['Bricks Special', 'Plates Special'], /^(Car Base|Vehicle|Cockpit)/],
  ['bracket', 'plates', ['Plates Special', 'Bricks Special'], /^Bracket/],
  ['plateCorner', 'plates', ['Plates'], /Corner/],
  ['plate', 'plates', ['Plates', 'Baseplates']],
  ['plateRound', 'plates', ['Plates Round Curved and Dishes']],
  ['wing', 'plates', ['Plates Wedged']],
  ['jumper', 'plates', ['Plates Special'], /Jumper|Cent(er|re) Stud|[12] Studs? with Groove|Only 2 studs|2 Studs, /],
  ['plateBall', 'plates', ['Plates Special'], /[Bb]all/],
  ['plateClip', 'plates', ['Plates Special'], /Clip/],
  ['plateHandle', 'plates', ['Plates Special'], /Handle|\bBar\b/],
  ['plateHole', 'plates', ['Plates Special'], /Pin|Axle|Wheel/],
  ['plateOther', 'plates', ['Plates Special']],
  ['tileCorner', 'tiles', ['Tiles'], /Corner/],
  ['tile', 'tiles', ['Tiles']],
  ['tileRound', 'tiles', ['Tiles Round and Curved']],
  ['tileOther', 'tiles', ['Tiles Special']],
  ['brickCorner', 'bricks', ['Bricks'], /Corner/],
  ['brick', 'bricks', ['Bricks']],
  ['brickSide', 'bricks', ['Bricks Special'], /Headlight|Studs? .*(on|On) /],
  ['brickRelief', 'bricks', ['Bricks Special'], /Masonry|Palisade|Grille|Groove/],
  ['brickRound', 'bricks', ['Bricks Round and Cones']],
  ['brickOther', 'bricks', ['Bricks Special']],
  ['slopeInverted', 'slopes', ['Bricks Sloped'], /Sloped Inverted/],
  ['slope', 'slopes', ['Bricks Sloped']],
  ['arch', 'slopes', ['Bricks Curved'], /Arch/],
  ['curveInverted', 'slopes', ['Bricks Curved'], /Curved Inverted/],
  ['curve', 'slopes', ['Bricks Curved']],
  ['wedge', 'slopes', ['Bricks Wedged']],
  ['pin', 'technic', ['Technic Pins']],
  ['axle', 'technic', ['Technic Axles']],
  ['bush', 'technic', ['Technic Bushes']],
  ['gear', 'technic', ['Technic Gears', 'Gear Parts']],
  ['connector', 'technic', ['Technic Connectors', 'Pneumatics']],
  ['beam', 'technic', ['Technic Beams', 'Technic Beams Special']],
  ['technicBrick', 'technic', ['Technic Bricks']],
  ['technicOther', 'technic', ['Technic Special', 'Technic Panels', 'Technic Steering, Suspension and Engine', 'Mechanical']],
  ['track', 'vehicles', ['Transportation - Land'], /^Vehicle Track/],
  ['tyre', 'vehicles', ['Wheels and Tyres'], /^Tyre/],
  ['wheel', 'vehicles', ['Wheels and Tyres']],
  ['cable', 'vehicles', ['Electronics', 'Magnets and Holders', 'String, Bands and Reels', 'Tubes and Hoses']],
  ['vehicleOther', 'vehicles', ['Transportation - Land', 'Transportation - Sea and Air']],
  ['weapon', 'things', ['Minifig Shields, Weapons, & Tools']],
  ['accessory', 'things', ['Minifig Accessories']],
  ['window', 'windows', ['Windows and Doors']],
  ['windscreen', 'windows', ['Windscreens and Fuselage']],
  ['panel', 'windows', ['Panels']],
  ['support', 'windows', ['Supports, Girders and Cranes']],
  ['hinge', 'hinges', ['Hinges, Arms and Turntables']],
  ['bar', 'hinges', ['Bars, Ladders and Fences'], /^(Bar|Antenna|Lever)\b/],
  ['fence', 'hinges', ['Bars, Ladders and Fences']],
  ['launcher', 'hinges', ['Projectiles / Launchers']],
  ['armour', 'hinges', ['Large Buildable Figures']],
  ['plant', 'nature', ['Plants & Trees']],
  ['animal', 'nature', ['Animals / Creatures', 'Animal / Creature Body Parts', 'Animal / Creature Accessories']],
  ['flame', 'nature', ['Energy Effects']],
  ['flag', 'nature', ['Flags, Banners and Signs']],
  ['rock', 'nature', ['Rock']],
  ['container', 'nature', ['Containers']],
] as const satisfies Known[];
export type Shape = typeof KNOWN[number][0] | 'figure' | 'other';

/** The shapes that one tells apart by counting studs. The numbers in the name of a tyre are not studs. */
const MEASURED: ReadonlySet<Shape> = new Set<Shape>([
  'bracket', 'plateCorner', 'plate', 'plateRound', 'wing', 'jumper', 'plateBall', 'plateClip', 'plateHandle', 'plateHole', 'plateOther',
  'tileCorner', 'tile', 'tileRound', 'tileOther', 'brickCorner', 'brick', 'brickSide', 'brickRelief', 'brickRound', 'brickOther',
  'slopeInverted', 'slope', 'arch', 'curveInverted', 'curve', 'wedge', 'axle', 'beam', 'technicBrick', 'panel',
]);

export function shapeOf(category: string, name: string): { shape: Shape; kind: Kind } {
  const all: readonly Known[] = KNOWN;
  const found = all.find(([, , categories, pattern]) => categories.includes(category) && (!pattern || pattern.test(name)));
  if (found) return { shape: found[0] as Shape, kind: found[1] };
  return isAboutFigures(category) ? { shape: 'figure', kind: 'figures' } : { shape: 'other', kind: 'misc' };
}

/** The smaller side first, whatever the name says: a part has no first side in a hand. An axle has only its length, and no width. */
export interface Studs {
  width: number;
  length: number;
  /** In bricks; 1 for what is not higher than one, and a bit. */
  height: number;
}

const SIDES = /(?<![\d/.])(\d{1,2}) x (\d{1,2})(?![\d/.])(?: x (\d{1,2})(?![\d/.]))?/g;

/** Null when its name does not tell, or when it is not by its studs that one knows it. */
export function studsIn(shape: Shape, name: string): Studs | null {
  if (!MEASURED.has(shape)) return null;
  const long = shape === 'axle' && /^Technic Axle (\d+)(?![\d.])/.exec(name);
  if (long) return { width: 0, length: Number(long[1]), height: 1 };
  // A bracket has two sides, "1 x 2 - 2 x 4": the second is the one that changes.
  const said = [...name.matchAll(SIDES)];
  const sides = shape === 'bracket' && / - /.test(name) ? said[1] : said[0];
  if (!sides) return null;
  const [one, other] = [Number(sides[1]), Number(sides[2])];
  return { width: Math.min(one, other), length: Math.max(one, other), height: Math.max(1, Number(sides[3] ?? 1)) };
}
