// The families of parts: what a person would put together in a box. Each category of the catalogue has its own, and a person may move it.
import type { Size } from '../containers/containers.ts';
import { isAboutFigures } from '../plan/figures.ts';
import type { Piece } from '../plan/types.ts';

/** In the order in which their boxes follow each other. A project keeps these names: they do not change. */
export const FAMILIES = [
  'plates', 'plates-special', 'plates-shaped', 'tiles', 'bricks', 'bricks-special', 'slopes', 'curves', 'technic', 'bars', 'nature', 'figures',
  'large-plates', 'windows', 'wheels', 'misc',
] as const;
export type Family = typeof FAMILIES[number];

/** How a person sorts by family. A container that is not named is chosen: see `rolesOf`. */
export interface FamilySettings {
  /** From how many of them a part has a cell of its own. */
  commonFrom: number;
  /** The volume, in cubic centimetres, beyond which a part never has one; 0 for no limit. */
  commonUpTo: number;
  /** The container of the common parts, that of the families and that of the large parts. */
  common?: string;
  boxes?: string;
  bulk?: string;
  /** The categories that a person moved to another family. */
  moved?: Record<string, Family>;
}

/** Until the person says otherwise. */
export const USUAL_FAMILIES: FamilySettings = { commonFrom: 25, commonUpTo: 2 };

/** A plate that is four studs wide, give or take what a drawing allows. */
const LARGE_WIDTH = 30;
/** Between a plate of one stud and one of two. */
const NARROW_WIDTH = 12;
const STUD = 8;

/** The family of each category, and its group: what is set apart first when a family fills several boxes. */
const CATEGORIES: { [category: string]: [Family, number] } = {
  'Plates': ['plates', 0],
  'Baseplates': ['misc', 0],
  'Plates Special': ['plates-special', 1],
  'Plates Round Curved and Dishes': ['plates-shaped', 0],
  'Plates Wedged': ['plates-shaped', 1],
  'Tiles': ['tiles', 0],
  'Tiles Special': ['tiles', 1],
  'Tiles Round and Curved': ['tiles', 1],
  'Bricks': ['bricks', 0],
  'Bricks Special': ['bricks-special', 0],
  'Bricks Round and Cones': ['bricks-special', 1],
  'Bricks Sloped': ['slopes', 0],
  'Bricks Curved': ['curves', 0],
  'Bricks Wedged': ['curves', 1],
  'Technic Pins': ['technic', 0],
  'Technic Axles': ['technic', 0],
  'Technic Connectors': ['technic', 0],
  'Technic Bushes': ['technic', 0],
  'Technic Gears': ['technic', 0],
  'Pneumatics': ['technic', 0],
  'Technic Bricks': ['technic', 1],
  'Technic Beams': ['technic', 1],
  'Technic Beams Special': ['technic', 1],
  'Technic Special': ['technic', 1],
  'Technic Panels': ['technic', 1],
  'Technic Steering, Suspension and Engine': ['technic', 1],
  'Mechanical': ['technic', 1],
  'Gear Parts': ['technic', 0],
  'Bars, Ladders and Fences': ['bars', 0],
  'Hinges, Arms and Turntables': ['bars', 1],
  'Large Buildable Figures': ['bars', 1],
  'Projectiles / Launchers': ['bars', 1],
  'Plants & Trees': ['nature', 0],
  'Animals / Creatures': ['nature', 1],
  'Animal / Creature Body Parts': ['nature', 1],
  'Animal / Creature Accessories': ['nature', 1],
  'Rock': ['nature', 1],
  'Energy Effects': ['nature', 1],
  'Flags, Banners and Signs': ['nature', 1],
  'Windscreens and Fuselage': ['windows', 0],
  'Windows and Doors': ['windows', 0],
  'Panels': ['windows', 1],
  'Supports, Girders and Cranes': ['windows', 1],
  'Containers': ['windows', 1],
  'Wheels and Tyres': ['wheels', 0],
  'Transportation - Land': ['wheels', 1],
  'Transportation - Sea and Air': ['wheels', 1],
  'Electronics': ['misc', 0],
  'Magnets and Holders': ['misc', 0],
  'Tools': ['misc', 0],
  'String, Bands and Reels': ['misc', 0],
  'Tubes and Hoses': ['misc', 0],
  'Stickers': ['misc', 0],
  'Other': ['misc', 0],
};

const known = (category: string): [Family, number] | undefined => (Object.hasOwn(CATEGORIES, category) ? CATEGORIES[category] : undefined);
const widthOf = ({ length, width }: Size): number => Math.min(length, width);
const lengthOf = ({ length, width }: Size): number => Math.max(length, width);

/** The large parts: soft bags suit them better than boxes. */
export const isBulky = (family: Family): boolean => ['large-plates', 'windows', 'wheels', 'misc'].includes(family);

/** The family of a part: that of its category, but a wide plate is a large plate. A category that is not known is with the rest. */
export function familyOf(category: string, size: Size | null, moved: FamilySettings['moved'] = {}): Family {
  const usual = isAboutFigures(category) ? 'figures' : known(category)?.[0] ?? 'misc';
  const family = Object.hasOwn(moved, category) ? moved[category] : usual;
  return family === 'plates' && size && widthOf(size) >= LARGE_WIDTH ? 'large-plates' : family;
}

/** The group of a part in its family: the plates of one stud before the wider ones, the brackets before the other special plates. */
export function groupOf(category: string, { name, size }: Pick<Piece, 'name' | 'size'>): number {
  if (category === 'Plates' && size) return widthOf(size) < NARROW_WIDTH ? 0 : 1;
  if (category === 'Plates Special' && name.includes('Bracket')) return 0;
  return known(category)?.[1] ?? 1;
}

/** The length of a part in studs, as one counts it by hand: 4 for "Brick 2 x 4", else from its measures, 0 when nothing tells it. */
export function studsOf({ name, size }: Pick<Piece, 'name' | 'size'>): number {
  const said = /(?<![\d/.])(\d{1,2}) x (\d{1,2})(?![\d/.])/.exec(name);
  if (said) return Math.max(1, Number(said[1]), Number(said[2]));
  return size ? Math.max(1, Math.round(lengthOf(size) / STUD)) : 0;
}

/** Its width, then its length, in studs. */
export const footprintOf = ({ size }: Pick<Piece, 'size'>): [number, number] =>
  (size ? [Math.round(widthOf(size) / STUD), Math.round(lengthOf(size) / STUD)] : [0, 0]);
