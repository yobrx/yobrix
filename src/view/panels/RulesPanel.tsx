// How things are sorted: by family or not, how full, and what goes where whatever the rest.
import { useMemo, useState } from 'react';
import { useDesk } from '../../controller/desk.ts';
import type { Say } from '../../i18n/words.ts';
import type { Container } from '../../model/containers/containers.ts';
import type { FamilySettings } from '../../model/families/families.ts';
import { unitName } from '../../model/containers/names.ts';
import type { Rule, RuleMatch } from '../../model/rules/rules.ts';
import { shiftedRule, switchedRule, withRuleFor, withoutRule } from '../../model/project/changes.ts';
import { ruleTold } from '../../told/rules.ts';
import { Check, Field, Icon, IconButton, Num } from '../basics.tsx';

/** What one starts from when one sorts by family for the first time. */
const FAMILIES = { commonFrom: 25, commonUpTo: 2 };

function Settings() {
  const { say, project: { families, fill, grouping }, change } = useDesk();
  const share = Math.round(fill * 100);
  const set = (next: FamilySettings, gesture: string) => change((now) => ({ ...now, families: next }), gesture);
  return (
    <fieldset>
      <Check label={say('rules.byFamily')} checked={!!families} onChange={(on) =>
        change(({ families: _, ...others }) => (on ? { ...others, families: FAMILIES } : others))} />
      {families ? (
        <>
          <Field label={say('rules.commonFrom')}>
            <Num value={families.commonFrom} least={2} most={10_000} whole onChange={(commonFrom) => set({ ...families, commonFrom }, 'commonFrom')} />
          </Field>
          <Field label={say('rules.commonUpTo')}>
            <Num value={families.commonUpTo} least={0} most={10_000} onChange={(commonUpTo) => set({ ...families, commonUpTo }, 'commonUpTo')} />
          </Field>
        </>
      ) : (
        <Field label={say('rules.grouping')}>
          <select value={grouping} onChange={(event) => change((now) => ({ ...now, grouping: event.target.value === 'part' ? 'part' : 'category' }))}>
            {(['category', 'part'] as const).map((one) => <option key={one} value={one}>{say(`rules.${one}`)}</option>)}
          </select>
        </Field>
      )}
      <Field label={say('rules.fill', { share })}>
        <input type="range" min={30} max={100} step={5} value={share}
          onChange={(event) => change((now) => ({ ...now, fill: Number(event.target.value) / 100 }), 'fill')} />
      </Field>
    </fieldset>
  );
}

const ABOUT = ['categories', 'parts', 'word'] as const;
const NAMED = { categories: 'rules.ofCategory', parts: 'rules.ofPart', word: 'rules.ofWord' } as const;

interface Target {
  key: string;
  container: string;
  /** Any of them when none is said. */
  unit?: number;
  name: string;
}
function targetsIn({ id, name, count, ...container }: Container, say: Say): Target[] {
  if (count === 1) return [{ key: id, container: id, name: unitName({ id, name, count, ...container }, 1) }];
  const units = Array.from({ length: count }, (_, i): Target =>
    ({ key: `${id}#${i + 1}`, container: id, unit: i + 1, name: unitName({ id, name, count, ...container }, i + 1) }));
  return [{ key: id, container: id, name: say('rules.anyUnit', { name }) }, ...units];
}

function matchOf(about: typeof ABOUT[number], what: string): RuleMatch {
  if (about === 'categories') return { categories: [what] };
  return about === 'word' ? { word: what.trim() } : { parts: what.split(/[\s,;]+/).filter(Boolean) };
}

function NewRule() {
  const { say, project: { containers }, collection, change } = useDesk();
  const [about, setAbout] = useState<typeof ABOUT[number]>('categories');
  const [what, setWhat] = useState('');
  const [where, setWhere] = useState('');
  const categories = useMemo(() => [...new Set(collection.parts.map(({ category }) => category))], [collection]);
  const places = containers.flatMap((one) => targetsIn(one, say));
  const place = places.find(({ key }) => key === where);
  const add = () => {
    if (!place || !what.trim()) return;
    change((now) => withRuleFor(now, matchOf(about, what), place.container, place.unit));
    setWhat('');
  };
  return (
    <form className="new-rule" onSubmit={(event) => {
      event.preventDefault();
      add();
    }}>
      <Field label={say('rules.new')}>
        <select value={about} onChange={(event) => {
          setAbout(ABOUT.find((one) => one === event.target.value) ?? 'categories');
          setWhat('');
        }}>
          {ABOUT.map((one) => <option key={one} value={one}>{say(NAMED[one])}</option>)}
        </select>
      </Field>
      <Field label={say('rules.what')}>
        {about === 'categories' ? (
          <select value={what} onChange={(event) => setWhat(event.target.value)}>
            <option value="" />{categories.map((one) => <option key={one}>{one}</option>)}
          </select>
        ) : <input type="text" value={what} onChange={(event) => setWhat(event.target.value)} />}
      </Field>
      <Field label={say('rules.where')}>
        <select value={where} onChange={(event) => setWhere(event.target.value)}>
          <option value="" />{places.map(({ key, name }) => <option key={key} value={key}>{name}</option>)}
        </select>
      </Field>
      <button type="submit" className="btn main" disabled={!place || !what.trim()}><Icon name="plus" />{say('do.add')}</button>
    </form>
  );
}

function RuleRow({ rule, isFirst, isLast }: { rule: Rule; isFirst: boolean; isLast: boolean }) {
  const { say, catalogue, project: { containers }, change } = useDesk();
  const nameOfPart = (part: string) => `${part} ${catalogue.part(part)?.name ?? ''}`.trim();
  return (
    <li className={rule.on ? undefined : 'off'}>
      <Check label={ruleTold(rule, containers, nameOfPart, say)} checked={rule.on}
        onChange={(on) => change((now) => switchedRule(now, rule.id, on))} />
      <IconButton name="up" label={say('do.up')} off={isFirst} onPress={() => change((now) => shiftedRule(now, rule.id, -1))} />
      <IconButton name="down" label={say('do.down')} off={isLast} onPress={() => change((now) => shiftedRule(now, rule.id, 1))} />
      {rule.kind === 'place' && <IconButton name="remove" label={say('do.remove')} onPress={() => change((now) => withoutRule(now, rule.id))} />}
    </li>
  );
}

export function RulesPanel() {
  const { say, project: { rules, held, families } } = useDesk();
  // By family, the smallest cells are for the common parts, and this rule says nothing.
  const seen = rules.filter(({ kind }) => !families || kind !== 'small');
  return (
    <div className="rules">
      <Settings />
      {held && <p className="note">{say('rules.held')}</p>}
      <NewRule />
      <ol>{seen.map((rule, i) => <RuleRow key={rule.id} rule={rule} isFirst={!i} isLast={i === seen.length - 1} />)}</ol>
    </div>
  );
}
