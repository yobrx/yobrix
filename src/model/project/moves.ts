// What a person moves by hand: some parts to another cell, or all that two cells hold. The rest of the plan does not move, and a rule
// remembers it for the day the plan is made anew.
import { type Container, cellKey } from '../containers/containers.ts';
import { type CellPlace, type HeldCell, heldOf, placeKey } from '../plan/held.ts';
import { EPSILON, fits, freeIn, litresOf } from '../plan/lots.ts';
import type { Cell, Piece, Plan } from '../plan/types.ts';
import type { PlaceRule, Rule } from '../rules/rules.ts';
import type { Project } from './project.ts';

/** `size`: it is too large for the cell; `room`: nothing more goes in. */
type Refusal = 'size' | 'room';
/** `left`: how many pieces stayed where they were, for want of room. */
export type Moved = { project: Project; left: number } | { refused: Refusal };

const BY_HAND = 'by-hand-';
export const isByHand = ({ id }: Rule): boolean => id.startsWith(BY_HAND);

const isSame = (a: CellPlace, b: CellPlace): boolean => placeKey(a) === placeKey(b);
export const cellAt = ({ cells }: Pick<Plan, 'cells'>, place: CellPlace): Cell | undefined => cells.find((cell) => isSame(cell, place));
export const piecesIn = ({ items }: Pick<Cell, 'items'>): Piece[] => items.flatMap(({ pieces }) => pieces);

/** The rules once these parts go there: what was said of them by hand before counts no more. */
function withRule(rules: Rule[], parts: string[], { container, unit, cell }: CellPlace): Rule[] {
  const moved = new Set(parts);
  const id = `${BY_HAND}${container}-${unit}-${cell}`;
  const others = rules.flatMap((rule): Rule[] => {
    if (!isByHand(rule) || rule.kind !== 'place') return [rule];
    const left = rule.match.parts?.filter((part) => !moved.has(part)) ?? [];
    return left.length ? [{ ...rule, match: { ...rule.match, parts: left } }] : [];
  });
  const known = others.find((rule): rule is PlaceRule => rule.id === id && rule.kind === 'place');
  const rule: PlaceRule = {
    id, on: true, kind: 'place', match: { parts: [...known?.match.parts ?? [], ...moved] },
    target: { container, units: [unit], cells: [cell] }, only: false, reserve: false,
  };
  return [rule, ...others.filter((one) => one !== known)];
}

/** The kept cells, with one that may have been empty. */
function heldWith(held: HeldCell[], cell: Cell): HeldCell[] {
  const { container, unit, cell: number, span } = cell;
  return held.some((one) => isSame(one, cell)) ? held : [...held, { container, unit, cell: number, span, parts: {} }];
}

/** Moves some parts of a cell to another one: all of them, or as many as there is room for. */
export function movedParts(project: Project, plan: Plan, { from, to, parts }: { from: CellPlace; to: CellPlace; parts: string[] }): Moved {
  const [source, target] = [cellAt(plan, from), cellAt(plan, to)];
  if (!source || !target || source === target) return { project, left: 0 };
  const wanted = piecesIn(source).filter(({ part }) => parts.includes(part));
  if (!wanted.every((piece) => fits(piece, target.inside))) return { refused: 'size' };
  let room = Math.max(0, freeIn(target));
  let left = 0;
  const going: Record<string, number> = {};
  for (const { part, litres, quantity } of wanted) {
    const count = litres > 0 ? Math.min(quantity, Math.floor((room + EPSILON) / litres)) : quantity;
    room -= count * litres;
    left += quantity - count;
    if (count) going[part] = (going[part] ?? 0) + count;
  }
  if (!Object.keys(going).length) return { refused: 'room' };
  const held = heldWith(heldOf(plan, project.held), target).map((one) => {
    if (!isSame(one, from) && !isSame(one, to)) return one;
    const sign = isSame(one, to) ? 1 : -1;
    const now = { ...one.parts };
    for (const [part, count] of Object.entries(going)) now[part] = (now[part] ?? 0) + sign * count;
    return { ...one, parts: Object.fromEntries(Object.entries(now).filter(([, count]) => count > 0)) };
  });
  return { project: { ...project, held, rules: withRule(project.rules, Object.keys(going), to) }, left };
}

const PART_OF_NAME = ' · ';
/** A name without the code it starts with: "A1 · Plates" is that of the cell A1 and of the plates in it. */
export function nameWithoutCode(name: string, code: string | undefined): string {
  if (!code) return name;
  if (name === code) return '';
  return name.startsWith(code + PART_OF_NAME) ? name.slice(code.length + PART_OF_NAME.length) : name;
}
export const nameWithCode = (name: string, code: string | undefined): string => [code, name].filter(Boolean).join(PART_OF_NAME);

/** Where the name of what is in a cell is: a plain box has that of its unit. */
function nameSpot({ cells }: Container, { unit, cell }: CellPlace) {
  return cells > 1 ? { names: 'cellNames', codes: 'cellCodes', key: cellKey(unit, cell) } as const
    : { names: 'unitNames', codes: 'unitCodes', key: String(unit) } as const;
}

interface Named {
  name: string;
  /** It was given after what is inside: it stays so where it goes. */
  isAuto: boolean;
}
function named(containers: Container[], place: CellPlace, { name, isAuto }: Named): Container[] {
  return containers.map((one) => {
    if (one.id !== place.container) return one;
    const { names, codes, key } = nameSpot(one, place);
    const { [key]: _, ...others } = one[names] ?? {};
    const whole = name && nameWithCode(name, one[codes]?.[key]);
    const { [key]: _auto, ...autos } = one.autoNames ?? {};
    return {
      ...one, [names]: whole ? { ...others, [key]: whole } : others,
      ...((one.autoNames || isAuto) && { autoNames: isAuto ? { ...autos, [key]: name } : autos }),
    };
  });
}

function nameThere(containers: Container[], place: CellPlace): Named {
  const own = containers.find(({ id }) => id === place.container);
  if (!own) return { name: '', isAuto: false };
  const { names, codes, key } = nameSpot(own, place);
  const name = nameWithoutCode(own[names]?.[key] ?? '', own[codes]?.[key]);
  return { name, isAuto: name !== '' && own.autoNames?.[key] === name };
}

const goesIn = (cell: Cell, target: Cell): Refusal | null => {
  const pieces = piecesIn(cell);
  if (!pieces.every((piece) => fits(piece, target.inside))) return 'size';
  return litresOf(pieces) <= target.capacity + EPSILON ? null : 'room';
};

/** Two cells give each other all they hold, with the names that say it; one of them may be empty. */
export function swapped(project: Project, plan: Plan, a: CellPlace, b: CellPlace): Moved {
  const [one, other] = [cellAt(plan, a), cellAt(plan, b)];
  if (!one || !other || one === other) return { project, left: 0 };
  const refused = goesIn(one, other) ?? goesIn(other, one);
  if (refused) return { refused };
  const all = heldWith(heldWith(heldOf(plan, project.held), one), other);
  const partsOf = (place: CellPlace): Record<string, number> => all.find((cell) => isSame(cell, place))?.parts ?? {};
  const [ofA, ofB] = [partsOf(a), partsOf(b)];
  const held = all.map((cell) => (isSame(cell, a) ? { ...cell, parts: ofB } : isSame(cell, b) ? { ...cell, parts: ofA } : cell));
  let { rules, containers } = project;
  for (const [parts, to] of [[ofA, b], [ofB, a]] as const) if (Object.keys(parts).length) rules = withRule(rules, Object.keys(parts), to);
  const [nameA, nameB] = [nameThere(containers, a), nameThere(containers, b)];
  containers = named(named(containers, a, nameB), b, nameA);
  return { project: { ...project, held, rules, containers }, left: 0 };
}

/** Says that a cell is put away, or not yet. From the first one on, the whole plan stays as it is. */
export function putAway(project: Project, plan: Plan, place: CellPlace, isDone: boolean): Project {
  const cell = cellAt(plan, place);
  if (!cell) return project;
  const held = heldWith(heldOf(plan, project.held), cell).map(({ isDone: before, ...one }): HeldCell =>
    ((isSame(one, place) ? isDone : before) ? { ...one, isDone: true } : one));
  return { ...project, held };
}

/** Makes the plan anew: only what is put away stays. */
export function madeAnew(project: Project): Project {
  const { held = [], ...others } = project;
  const done = held.filter(({ isDone }) => isDone);
  return done.length ? { ...others, held: done } : others;
}
