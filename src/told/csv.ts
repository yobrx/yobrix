// The lists as a spreadsheet opens them: a line for each part, or for each part of each set or of each cell.
import type { Say } from '../i18n/words.ts';
import type { Plan } from '../model/plan/types.ts';
import type { Contents } from '../model/print/contents.ts';
import { type ListLine, type SetList, listByPlace } from '../model/print/lists.ts';
import type { Project } from '../model/project/project.ts';
import { nameOf } from './plan.ts';

type Value = string | number;
/** Quotes where the value needs them. A text that a spreadsheet would run as a formula is made a plain one. */
function written(value: Value): string {
  const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
const csvOf = (lines: Value[][]): string => `${lines.map((line) => line.map(written).join(',')).join('\n')}\n`;

const placesOf = ({ places }: ListLine, { containers }: Project, say: Say): string => places.map((cell) => nameOf(cell, containers, say)).join(' ; ');
const heads = (say: Say): Value[] => [say('parts.number'), say('parts.name'), say('list.now'), say('list.all')];

export const csvByNumber = (lines: ListLine[], project: Project, say: Say): string => csvOf([
  [...heads(say), say('parts.places')],
  ...lines.map((line) => [line.part, line.name, line.now, line.all, placesOf(line, project, say)]),
]);

export const csvBySet = (sets: SetList[], project: Project, say: Say): string => csvOf([
  [say('panel.sets'), say('sets.name'), say('parts.number'), say('parts.name'), say('parts.quantity'), say('parts.places')],
  ...sets.flatMap(({ set, info, lines }) =>
    lines.map((line) => [set.number, info?.name ?? '', line.part, line.name, line.all, placesOf(line, project, say)])),
]);

export const csvByPlace = (contents: Contents, plan: Plan, { containers }: Project, say: Say): string => csvOf([
  [say('parts.places'), ...heads(say)],
  ...listByPlace(contents, plan, containers).flatMap(({ cell, parts }) =>
    parts.map(({ part, name, now, all }) => [nameOf(cell, containers, say), part, name, now, all])),
]);
