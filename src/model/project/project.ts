// A project: the sets of a person, their containers and their rules, in a file they open and save. The plan is not in it: it is made again.
import { type Container, type Size, cellKey } from '../containers/containers.ts';
import type { OwnedSet } from '../parts/parts.ts';
import type { Grouping } from '../plan/items.ts';
import type { PlanSettings } from '../plan/plan.ts';
import type { Rule, RuleMatch, RuleTarget } from '../rules/rules.ts';
import { ProjectError, type Reader, readerOf } from './reader.ts';

const VERSION = 1;

export interface Project extends PlanSettings {
  name: string;
  sets: OwnedSet[];
  grouping: Grouping;
}

export const newProject = (name: string): Project => ({
  name,
  sets: [],
  containers: [],
  fill: 0.75,
  grouping: 'category',
  rules: [{ id: 'figures', on: false, kind: 'figures', container: null }, { id: 'small', on: true, kind: 'small' }],
});

const sizeOf = (reader: Reader): Size =>
  ({ length: reader.number('length', 0, 5000), width: reader.number('width', 0, 5000), height: reader.number('height', 0, 5000) });

const setOf = (reader: Reader): OwnedSet => ({
  number: reader.text('number'),
  quantity: reader.whole('quantity', 1, 1000),
  isBuilt: reader.truth('isBuilt'),
  withSpares: reader.truth('withSpares'),
});

function containerOf(reader: Reader): Container {
  const [count, cells] = [reader.whole('count', 0, 1000), reader.whole('cells', 1, 500)];
  const inside = reader.maybe('inside');
  const container: Container = {
    id: reader.text('id'),
    name: reader.text('name'),
    count,
    cells,
    litres: reader.number('litres', 0, 10_000),
    inside: inside && sizeOf(inside),
  };
  if (reader.truth('aside')) container.aside = true;
  const unitsAside = reader.wholes('unitsAside');
  if (unitsAside.length) container.unitsAside = unitsAside;
  const cellsAside = reader.texts('cellsAside');
  if (cellsAside.length) container.cellsAside = cellsAside;
  const unitNames = reader.names('unitNames');
  if (unitNames) container.unitNames = unitNames;
  const cellNames = reader.names('cellNames');
  if (cellNames) container.cellNames = cellNames;
  return container;
}

function matchOf(reader: Reader): RuleMatch {
  const within = reader.maybe('within');
  return {
    categories: reader.texts('categories'),
    parts: reader.texts('parts'),
    word: reader.has('word') ? reader.text('word') : undefined,
    within: within ? sizeOf(within) : undefined,
  };
}

const targetOf = (reader: Reader): RuleTarget =>
  ({ container: reader.text('container'), units: reader.wholes('units'), cells: reader.wholes('cells') });

function ruleOf(reader: Reader): Rule {
  const base = { id: reader.text('id'), on: reader.truth('on') };
  const kind = reader.oneOf('kind', ['place', 'figures', 'small']);
  if (kind === 'small') return { ...base, kind };
  if (kind === 'figures') return { ...base, kind, container: reader.has('container') ? reader.text('container') : null };
  return {
    ...base,
    kind,
    match: matchOf(reader.inner('match')),
    target: targetOf(reader.inner('target')),
    only: reader.truth('only'),
    reserve: reader.truth('reserve'),
  };
}

function refuseTwice(ids: string[], where: string): void {
  const twice = ids.find((id, i) => ids.indexOf(id) !== i);
  if (twice !== undefined) throw new ProjectError('twice', `${where} "${twice}"`);
}

/** Reads the text of a file. Fails with a `ProjectError` that says what is wrong and where; nothing is guessed. */
export function readProject(text: string): Project {
  const reader = readerOf(text);
  if (reader.whole('yobrix', 1, Number.MAX_SAFE_INTEGER) > VERSION) throw new ProjectError('newer', 'yobrix');
  const project: Project = {
    name: reader.text('name'),
    sets: reader.list('sets').map(setOf),
    containers: reader.list('containers').map(containerOf),
    fill: reader.number('fill', 0.05, 1),
    grouping: reader.oneOf('grouping', ['category', 'part']),
    rules: reader.list('rules').map(ruleOf),
  };
  refuseTwice(project.containers.map(({ id }) => id), 'containers');
  refuseTwice(project.rules.map(({ id }) => id), 'rules');
  return project;
}

export const writeProject = (project: Project): string => `${JSON.stringify({ yobrix: VERSION, ...project }, null, 2)}\n`;

/** The name of a unit: the one it was given, else that of its container and its number. */
export function unitName({ name, count, unitNames }: Container, unit: number): string {
  return unitNames?.[unit] || (count > 1 ? `${name} ${unit}` : name);
}

/** The name of a cell within its unit: the one it was given, else its number. Empty when the unit is a plain box. */
export function cellName({ cells, cellNames }: Container, unit: number, cell: number): string {
  return cellNames?.[cellKey(unit, cell)] || (cells > 1 ? String(cell) : '');
}
