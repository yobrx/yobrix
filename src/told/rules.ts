// The rules in words: what goes where.
import type { Say } from '../i18n/words.ts';
import type { Container } from '../model/containers/containers.ts';
import { unitName } from '../model/containers/names.ts';
import type { PlaceRule, Rule, RuleMatch, RuleTarget } from '../model/rules/rules.ts';
import { cellLabel } from './labels.ts';
import { nameOfKind } from './plan.ts';

/** More parts than that are counted, and not named. */
const NAMED = 4;

function matchTold({ categories, parts, word, within }: RuleMatch, nameOfPart: (part: string) => string, say: Say): string {
  const named = parts?.slice(0, NAMED).map(nameOfPart).join(', ') ?? '';
  const more = (parts?.length ?? 0) - NAMED;
  return [
    ...(categories?.length ? [categories.join(', ')] : []),
    ...(named ? [more > 0 ? say('rule.more', { parts: named, count: more }) : named] : []),
    ...(word ? [say('rule.word', { word })] : []),
    ...(within ? [say('rule.within', { size: [within.length, within.width, within.height].join(' × ') })] : []),
  ].join(' ; ');
}

function targetTold({ container: id, units, cells }: RuleTarget, containers: Container[], say: Say): string {
  const container = containers.find((one) => one.id === id);
  if (!container || !units?.length) return nameOfKind(id, containers);
  const named = units.map((unit) => unitName(container, unit)).join(', ');
  if (!cells?.length) return named;
  return say('plan.cell', { unit: named, cell: cells.map((cell) => cellLabel(container, { unit: units[0], cell, span: 1 }).code).join(', ') });
}

type NameOfPart = (part: string) => string;
const placeTold = ({ match, target, only, reserve }: PlaceRule, containers: Container[], nameOfPart: NameOfPart, say: Say) => [
  say('rule.place', { what: matchTold(match, nameOfPart, say), where: targetTold(target, containers, say) }),
  ...(only ? [say('rule.only')] : []),
  ...(reserve ? [say('rule.reserve')] : []),
].join(' · ');

export function ruleTold(rule: Rule, containers: Container[], nameOfPart: (part: string) => string, say: Say): string {
  if (rule.kind === 'small') return say('rule.small');
  if (rule.kind === 'place') return placeTold(rule, containers, nameOfPart, say);
  return rule.container ? say('rule.figuresIn', { where: nameOfKind(rule.container, containers) }) : say('rule.figures');
}
