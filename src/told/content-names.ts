// Names for the boxes and the cells, after what the plan puts in them. What a person wrote is never replaced: only an empty name, one that
// is its code, or one given here that nobody changed since. The names are short: a tired parent and a child read them.
import type { Key, Say } from '../i18n/words.ts';
import { type Container, cellKey, isUsed } from '../model/containers/containers.ts';
import { type Family, type FamilySettings, familyOf, groupOf, studsOf } from '../model/families/families.ts';
import { familiesIn } from '../model/families/report.ts';
import { bySize } from '../model/plan/kin.ts';
import type { Cell, Piece, Plan } from '../model/plan/types.ts';
import { nameWithCode, nameWithoutCode, piecesIn } from '../model/project/moves.ts';
import type { Project } from '../model/project/project.ts';
import { partName } from './part-name.ts';

/** From this share of the room on, what is not of the first family is said: "+ more". */
const NOTABLE = 0.1;
/** From this share on, a part gives its name to its cell. */
const MOST_OF_IT = 0.5;
const LONGEST = 60;

/** A box that only holds one group of its family says so. */
const GROUPS: Partial<Record<Family, [Key, Key?]>> = {
  'plates': ['name.group.platesNarrow', 'name.group.platesWide'], 'plates-special': ['name.group.brackets'],
  'plates-shaped': ['name.group.platesRound', 'name.group.platesWedge'], 'bricks-special': ['name.group.bricksSpecial', 'name.group.bricksRound'],
  'technic': ['name.group.technicSmall', 'name.group.technicBeams'], 'curves': ['name.group.curves', 'name.group.wedges'],
  'bars': ['name.group.bars', 'name.group.hinges'], 'nature': ['name.group.plants', 'name.group.animals'],
  'windows': ['name.group.windows', 'name.group.panels'], 'wheels': ['name.group.wheels', 'name.group.vehicles'],
};

/** The families whose parts one chooses by their length. */
const MEASURED: Family[] =
  ['plates', 'plates-special', 'plates-shaped', 'large-plates', 'tiles', 'bricks', 'bricks-special', 'slopes', 'curves'];

const litresOf = (pieces: Piece[]): number => pieces.reduce((sum, { litres, quantity }) => sum + litres * quantity, 0);
const cut = (name: string, end = ''): string => name.slice(0, LONGEST - end.length).trim() + end;

/** The shortest part and the longest, in studs. */
type Lengths = [from: number, to: number];
interface Named {
  name: string;
  /** Null when not all are known, or when they tell nothing. */
  lengths: Lengths | null;
  /** The sizes that take most of the room, two at most: "2×3, 2×4". Empty when they are more. */
  sizes: string;
}

const SIZE = /(?<![\d/.])(\d{1,2}) x (\d{1,2})(?![\d/.])/;
/** From this share of the room on, one size, or two, say what a box holds. */
const MOST_SIZES = 0.6;
function sizesTold(pieces: Piece[]): string {
  const bySize = Map.groupBy(pieces, ({ name }) => SIZE.exec(name)?.slice(1, 3).join('×') ?? '');
  const most = [...bySize].map(([size, own]) => ({ size, litres: litresOf(own) })).sort((a, b) => b.litres - a.litres);
  const enough = MOST_SIZES * litresOf(pieces);
  const told = most[0].litres >= enough ? most.slice(0, 1) : most.slice(0, 2);
  if (told.some(({ size }) => !size) || told.reduce((sum, { litres }) => sum + litres, 0) < enough) return '';
  return told.map(({ size }) => size).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).join(', ');
}

/** What a whole box holds: its first family, and "+ more" if the rest counts. */
function boxNamed({ items }: Cell, moved: FamilySettings['moved'], say: Say): Named {
  const [family] = familiesIn({ items }, { moved });
  const own = items.flatMap(({ category, pieces }) =>
    pieces.filter(({ size }) => familyOf(category, size, moved) === family).map((piece) => ({ piece, group: groupOf(category, piece) })));
  const all = items.flatMap(({ pieces }) => pieces);
  const total = litresOf(all);
  const rails = litresOf(all.filter(({ name }) => name.startsWith('Vehicle Track, Train')));
  const isRails = rails > total / 2;
  const groups = new Set(own.map(({ group }) => group));
  const only = groups.size === 1 ? GROUPS[family]?.[own[0].group] : undefined;
  const rest = total - (isRails ? rails : litresOf(own.map(({ piece }) => piece)));
  const name = say(isRails ? 'name.rails' : only ?? `family.${family}`);
  const studs = own.map(({ piece }) => studsOf(piece));
  const tells = !isRails && MEASURED.includes(family) && studs.every(Boolean);
  return {
    name: rest > NOTABLE * total && family !== 'misc' ? `${name} ${say('name.andMore')}` : name,
    lengths: tells ? [Math.min(...studs), Math.max(...studs)] : null,
    sizes: tells ? sizesTold(own.map(({ piece }) => piece)) : '',
  };
}

/** What a cell holds: the part that takes most of it, else its family. `part`: tells apart two parts that have the same short name. */
function cellNamed(cell: Cell, moved: FamilySettings['moved'], say: Say): { name: string; part: string } {
  const pieces = piecesIn(cell);
  const [[base, own], ...others] = [...Map.groupBy(pieces, ({ base: one }) => one)].sort(([, a], [, b]) => litresOf(b) - litresOf(a));
  if (litresOf(own) < MOST_OF_IT * litresOf(pieces)) return { name: boxNamed(cell, moved, say).name, part: '' };
  // The version without a print has the shortest name.
  const [{ name }] = own.toSorted((a, b) => a.name.length - b.name.length);
  return { name: partName(name, say) + (others.length ? ` ${say('name.andMore')}` : ''), part: others.length ? '' : base };
}

function lengthTold([from, to]: Lengths, i: number, last: number, say: Say): string {
  if (to === 1) return say('name.length.one');
  if (i === 0) return say('name.length.upTo', { to });
  if (i === last) return say('name.length.from', { from });
  return from === to ? say('name.length.exactly', { to }) : say('name.length.between', { from, to });
}

/** Several boxes of one name are told apart by the length of their parts, else by their sizes, else by numbers, given later. */
function toldApart(boxes: Named[], say: Say): string[] {
  const names = boxes.map(({ name }) => name);
  const sorted = boxes.flatMap(({ lengths }, at) => (lengths ? [{ at, lengths }] : []))
    .sort((a, b) => a.lengths[0] - b.lengths[0] || a.lengths[1] - b.lengths[1]);
  const isMixed = sorted.some(({ lengths: [from] }, i) => i > 0 && sorted[i - 1].lengths[1] >= from);
  if (boxes.length < 2) return names;
  if (sorted.length < boxes.length || isMixed)
    return boxes.map(({ name, lengths, sizes }) => cut(name, sizes ? ` ${sizes}` : lengths ? lengthTold(lengths, 1, 2, say) : ''));
  for (const [i, { at, lengths }] of sorted.entries()) names[at] = cut(names[at], lengthTold(lengths, i, sorted.length - 1, say));
  return names;
}

/** "Plates, special plates"; Technic is a name, and keeps its capital. */
const listed = (names: string[]): string =>
  names.map((name, i) => (i === 0 || name.startsWith('Technic') ? name : name[0].toLowerCase() + name.slice(1))).join(', ');
/** What a cell holds, without the parts whose size is not known, unless there is nothing else: they are its guests, and name nothing. */
function measured(cell: Cell): Cell {
  const { sized } = bySize(cell.items);
  return sized.length ? { ...cell, items: sized } : cell;
}
const placeOf = (container: string, key: string): string => `${container}#${key}`;

/** The name of each box and of each cell that holds something, by its place. */
function namesOf({ containers, families }: Project, plan: Plan, say: Say): Map<string, string> {
  const moved = families?.moved;
  const names = new Map<string, string>();
  const full = plan.cells.filter(({ items }) => items.length).map(measured);
  const single = new Set(containers.filter(({ cells }) => cells === 1).map(({ id }) => id));
  const boxes = full.filter(({ container }) => single.has(container)).map((cell) => ({ cell, ...boxNamed(cell, moved, say) }));
  for (const same of Map.groupBy(boxes, ({ name }) => name).values())
    for (const [i, name] of toldApart(same, say).entries()) {
      const { container, unit } = same[i].cell;
      names.set(placeOf(container, String(unit)), name);
    }
  const small = full.filter(({ container }) => !single.has(container));
  for (const cells of Map.groupBy(small, ({ container, unit }) => placeOf(container, String(unit)))) {
    const first = Map.groupBy(cells[1], (cell) => familiesIn(cell, { moved })[0]);
    // The two families that have the most cells.
    const most = [...first].sort(([, a], [, b]) => b.length - a.length).slice(0, 2);
    names.set(cells[0], listed(most.map(([family]) => say(`family.${family}`))));
  }
  const told = small.map((cell) => ({ cell, ...cellNamed(cell, moved, say) }));
  for (const same of Map.groupBy(told, ({ name }) => name).values()) {
    const areSeveral = new Set(same.map(({ part }) => part)).size > 1;
    for (const { cell, name, part } of same)
      names.set(placeOf(cell.container, cellKey(cell.unit, cell.cell)), cut(name, areSeveral && part ? ` ${part}` : ''));
  }
  return names;
}

interface Spot { key: string; names: 'unitNames' | 'cellNames'; codes: 'unitCodes' | 'cellCodes' }
/** Where the names of a container are, but for what is put aside: the plan does not know what is in it. */
function spotsOf(container: Container): Spot[] {
  const units = Array.from({ length: container.aside ? 0 : container.count }, (_, i) => i + 1)
    .filter((unit) => !container.unitsAside?.includes(unit));
  const cells = container.cells === 1 ? [] : Array.from({ length: container.cells }, (_, i) => i + 1);
  return [
    ...units.map((unit): Spot => ({ key: String(unit), names: 'unitNames', codes: 'unitCodes' })),
    ...units.flatMap((unit) => cells.filter((cell) => isUsed(container, unit, cell))
      .map((cell): Spot => ({ key: cellKey(unit, cell), names: 'cellNames', codes: 'cellCodes' }))),
  ];
}

const writtenAt = (container: Container, { key, names, codes }: Spot): string =>
  nameWithoutCode(container[names]?.[key]?.trim() ?? '', container[codes]?.[key]);
/** A person wrote it. */
const isTheirs = (container: Container, spot: Spot): boolean => {
  const name = writtenAt(container, spot);
  return name !== '' && name !== container.autoNames?.[spot.key];
};

/** The names that change, with an empty one for what is not there any more. */
function changesIn(project: Project, plan: Plan, say: Say): { container: Container; spot: Spot; name: string }[] {
  const names = namesOf(project, plan, say);
  const all = project.containers.flatMap((container) => spotsOf(container).map((spot) => ({ container, spot })));
  const units = all.filter(({ spot }) => spot.names === 'unitNames');
  const taken = new Set(units.filter(({ container, spot }) => isTheirs(container, spot))
    .map(({ container, spot }) => writtenAt(container, spot)));
  return all.filter(({ container, spot }) => !isTheirs(container, spot)).map(({ container, spot }) => {
    const wanted = names.get(placeOf(container.id, spot.key)) ?? '';
    let name = cut(wanted);
    if (spot.names === 'unitNames' && wanted) {
      for (let n = 2; taken.has(name); n++) name = cut(wanted, ` ${n}`);
      taken.add(name);
    }
    return { container, spot, name };
  }).filter(({ container, spot, name }) => name !== writtenAt(container, spot));
}

/** How many names would change. */
export const namesToGive = (project: Project, plan: Plan, say: Say): number => changesIn(project, plan, say).length;

function withName(container: Container, { key, names, codes }: Spot, name: string): Container {
  const { [key]: _, ...others } = container[names] ?? {};
  const { [key]: _auto, ...autos } = container.autoNames ?? {};
  if (!name) return { ...container, [names]: others, autoNames: autos };
  return { ...container, [names]: { ...others, [key]: nameWithCode(name, container[codes]?.[key]) }, autoNames: { ...autos, [key]: name } };
}

export function namedAfterContent(project: Project, plan: Plan, say: Say): Project {
  const changes = Map.groupBy(changesIn(project, plan, say), ({ container }) => container);
  if (!changes.size) return project;
  const containers = project.containers.map((container) =>
    (changes.get(container) ?? []).reduce((one, { spot, name }) => withName(one, spot, name), container));
  return { ...project, containers };
}
