// A project: the sets of a person, their containers and their rules, in a file they open and save. The plan is not in it: it is made again.
import type { Playing } from '../colours/play.ts';
import { FAMILIES, type FamilySettings, USUAL_FAMILIES } from '../families/families.ts';
import type { OwnedSet } from '../parts/parts.ts';
import type { Grouping } from '../plan/items.ts';
import type { PlanSettings } from '../plan/plan.ts';
import type { LabelSettings } from '../print/settings.ts';
import type { Rule, RuleMatch, RuleTarget } from '../rules/rules.ts';
import { containerOf, sizeOf } from './containers.ts';
import { heldCellOf } from './held-cells.ts';
import { labelSettingsOf } from './label-settings.ts';
import { colourBoxesIn, playIn } from './played.ts';
import { ProjectError, type Reader, readerOf } from './reader.ts';

const VERSION = 1;

/** For whom the page is: it shows more or less, and the plan does not depend on it. Children sort by colour, beside the plan. */
export const MODES = ['kids', 'parents', 'collector'] as const;
export type Mode = typeof MODES[number];

export interface Project extends PlanSettings, Omit<Playing, 'containers'> {
  name: string;
  /** Without it, all is shown, as for a collector. */
  mode?: Mode;
  sets: OwnedSet[];
  /** There are other parts than those of the sets: the usual ones are counted too, as many as the boxes have room for. */
  withUsual?: boolean;
  grouping: Grouping;
  /** What was chosen for the labels; the rest is as usual. */
  labels?: Partial<LabelSettings>;
}

export const newProject = (name: string): Project => ({
  name,
  sets: [],
  containers: [],
  fill: 0.75,
  grouping: 'category',
  rules: [{ id: 'figures', on: false, kind: 'figures', container: null }, { id: 'small', on: true, kind: 'small' }],
});

export const isBlank = ({ sets, containers }: Project): boolean => !sets.length && !containers.length;

/** The project in this mode. Nothing of it is lost, and no part moves; one where there is nothing yet also starts as the mode wants it. */
export function inMode(project: Project, mode: Mode): Project {
  if (!isBlank(project)) return { ...project, mode };
  const { withUsual: _, ...others } = project;
  // For parents, the boxes are enough to start.
  return mode === 'parents' ? { ...others, mode, withUsual: true, families: project.families ?? { ...USUAL_FAMILIES } } : { ...others, mode };
}

const setOf = (reader: Reader): OwnedSet => ({
  number: reader.text('number'),
  quantity: reader.whole('quantity', 1, 1000),
  isBuilt: reader.truth('isBuilt'),
  withSpares: reader.truth('withSpares'),
});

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
  if (kind === 'figures') {
    const container = reader.has('container') ? reader.text('container') : null;
    return reader.truth('isShared') ? { ...base, kind, container, isShared: true } : { ...base, kind, container };
  }
  return {
    ...base,
    kind,
    match: matchOf(reader.inner('match')),
    target: targetOf(reader.inner('target')),
    only: reader.truth('only'),
    reserve: reader.truth('reserve'),
  };
}

function familiesOf(reader: Reader): FamilySettings {
  const families: FamilySettings = { commonFrom: reader.whole('commonFrom', 2, 10_000), commonUpTo: reader.number('commonUpTo', 0, 10_000) };
  for (const role of ['common', 'boxes', 'bulk'] as const) if (reader.has(role)) families[role] = reader.text(role);
  const moved = reader.maybe('moved');
  if (moved) families.moved = Object.fromEntries(moved.names().map((category) => [category, moved.oneOf(category, [...FAMILIES])]));
  return families;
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
  if (reader.has('mode')) project.mode = reader.oneOf('mode', [...MODES]);
  if (reader.truth('withUsual')) project.withUsual = true;
  const colourBoxes = reader.maybe('colourBoxes');
  if (colourBoxes) project.colourBoxes = colourBoxesIn(colourBoxes);
  const play = reader.maybe('play');
  if (play) project.play = playIn(play);
  const families = reader.maybe('families');
  if (families) project.families = familiesOf(families);
  const labels = reader.maybe('labels');
  if (labels) project.labels = labelSettingsOf(labels);
  if (reader.has('held')) project.held = reader.list('held').map(heldCellOf);
  refuseTwice(project.containers.map(({ id }) => id), 'containers');
  refuseTwice(project.rules.map(({ id }) => id), 'rules');
  return project;
}

export const writeProject = (project: Project): string => `${JSON.stringify({ yobrix: VERSION, ...project }, null, 2)}\n`;
