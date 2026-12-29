// The changes a person makes to a project, one by one. Each gives a new project and leaves the one before as it was, for "Undo".
import { type Container, type UnitPlace, cellKey } from '../containers/containers.ts';
import type { Mark } from '../containers/marks.ts';
import type { OwnedSet } from '../parts/parts.ts';
import type { LabelSettings } from '../print/settings.ts';
import type { Rule, RuleMatch } from '../rules/rules.ts';
import type { Project } from './project.ts';

/** The first of `box-1`, `box-2`… that nothing has yet. */
function freeId(prefix: string, taken: string[]): string {
  let n = 1;
  while (taken.includes(`${prefix}-${n}`)) n++;
  return `${prefix}-${n}`;
}

/** Adds sets by number; one that is already there gets a copy more. */
export function withSets(project: Project, numbers: string[]): Project {
  const sets = [...project.sets];
  for (const number of numbers) {
    const at = sets.findIndex((set) => set.number === number);
    if (at < 0) sets.push({ number, quantity: 1, isBuilt: false, withSpares: true });
    else sets[at] = { ...sets[at], quantity: sets[at].quantity + 1 };
  }
  return { ...project, sets };
}

export const changedSet = (project: Project, number: string, change: Partial<OwnedSet>): Project =>
  ({ ...project, sets: project.sets.map((set) => (set.number === number ? { ...set, ...change } : set)) });

export const withoutSet = (project: Project, number: string): Project =>
  ({ ...project, sets: project.sets.filter((set) => set.number !== number) });

export function withContainer(project: Project, container: Omit<Container, 'id'>): Project {
  const id = freeId('box', project.containers.map((one) => one.id));
  return { ...project, containers: [...project.containers, { id, ...container }] };
}

export const changedContainer = (project: Project, id: string, change: Partial<Container>): Project =>
  ({ ...project, containers: project.containers.map((one) => (one.id === id ? { ...one, ...change } : one)) });

/** A container goes with the rules that send something to it, and with what it kept. */
export function withoutContainer(project: Project, id: string): Project {
  const { held, labels, ...others } = project;
  const { [id]: _, ...faces } = labels?.faces ?? {};
  return {
    ...others,
    ...(labels && { labels: { ...labels, faces } }),
    ...(held && { held: held.filter(({ container }) => container !== id) }),
    containers: project.containers.filter((one) => one.id !== id),
    rules: project.rules.filter((rule) => rule.kind !== 'place' || rule.target.container !== id)
      .map((rule) => (rule.kind === 'figures' && rule.container === id ? { ...rule, container: null } : rule)),
  };
}

/** Changes what is wanted on the labels. */
export const withLabels = (project: Project, change: Partial<LabelSettings>): Project =>
  ({ ...project, labels: { ...project.labels, ...change } });

type Names = 'unitNames' | 'unitCodes' | 'cellNames' | 'cellCodes';
/** Writes a name or a code, of a unit or of a cell; an empty one is taken out. */
export function renamed(project: Project, id: string, { names, unit, cell, text }: {
  names: Names; unit: number; cell?: number; text: string;
}): Project {
  const own = project.containers.find((one) => one.id === id);
  if (!own) return project;
  const key = cell === undefined ? String(unit) : cellKey(unit, cell);
  const { [key]: _, ...others } = own[names] ?? {};
  return changedContainer(project, id, { [names]: text.trim() ? { ...others, [key]: text } : others });
}

export function marked(project: Project, id: string, unit: number, change: Partial<Mark>): Project {
  const own = project.containers.find((one) => one.id === id);
  const mark = Object.fromEntries(Object.entries({ ...own?.marks?.[unit], ...change }).filter(([, value]) => value !== undefined));
  return changedContainer(project, id, { marks: { ...own?.marks, [unit]: mark } });
}

/** Packs a box in another, to carry it there; without a place, it is taken out. */
export function packed(project: Project, { container: id, unit }: UnitPlace, place: UnitPlace | null): Project {
  const { [unit]: _, ...others } = project.containers.find((one) => one.id === id)?.packedIn ?? {};
  return changedContainer(project, id, { packedIn: place ? { ...others, [unit]: place } : others });
}

export const switchedRule = (project: Project, id: string, on: boolean): Project =>
  ({ ...project, rules: project.rules.map((rule): Rule => (rule.id === id ? { ...rule, on } : rule)) });

export const withoutRule = (project: Project, id: string): Project =>
  ({ ...project, rules: project.rules.filter((rule) => rule.id !== id) });

/** Puts a rule before, or after, the one beside it. */
export function shiftedRule(project: Project, id: string, by: -1 | 1): Project {
  const rules = [...project.rules];
  const at = rules.findIndex((rule) => rule.id === id);
  if (at < 0 || !rules[at + by]) return project;
  [rules[at], rules[at + by]] = [rules[at + by], rules[at]];
  return { ...project, rules };
}

/** A new rule comes first: it is the one that the person thinks of. */
export function withRuleFor(project: Project, match: RuleMatch, container: string, unit?: number): Project {
  const id = freeId('rule', project.rules.map((rule) => rule.id));
  const target = unit ? { container, units: [unit] } : { container };
  return { ...project, rules: [{ id, on: true, kind: 'place', match, target, only: false, reserve: false }, ...project.rules] };
}
