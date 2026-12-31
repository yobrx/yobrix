// The sets one has: added by number or by name, and whether they stay built.
import { useMemo, useState } from 'react';
import { useDesk } from '../../controller/desk.ts';
import type { OwnedSet } from '../../model/parts/parts.ts';
import { changedSet, withSets, withoutSet } from '../../model/project/changes.ts';
import { Check, Empty, Heads, Icon, IconButton, Num } from '../basics.tsx';

const OFFERS = 8;
/** Several numbers at once, as one copies them from a list. */
const NUMBERS = /^\s*\d+(-\d+)?([\s,;]+\d+(-\d+)?)+\s*$/;

function AddSet() {
  const { say, catalogue, change, tell } = useDesk();
  const [said, setSaid] = useState('');
  const offers = useMemo(() => (NUMBERS.test(said) ? [] : catalogue.findSets(said, OFFERS)), [catalogue, said]);
  const add = (numbers: string[]) => {
    const known = numbers.flatMap((number) => catalogue.set(number)?.number ?? []);
    const unknown = numbers.filter((number) => !catalogue.set(number));
    if (known.length) change((now) => withSets(now, known));
    if (unknown.length) return tell(say('tell.unknownSets', { sets: unknown.join(', ') }), true);
    setSaid('');
  };
  return (
    <form className="add-set" onSubmit={(event) => {
      event.preventDefault();
      if (NUMBERS.test(said)) return add(said.split(/[\s,;]+/).filter(Boolean));
      const exact = catalogue.set(said) ?? offers[0];
      if (exact) add([exact.number]);
      else if (said.trim()) add([said.trim()]);
    }}>
      <input type="text" value={said} placeholder={say('sets.add')} aria-label={say('sets.add')} onChange={(event) => setSaid(event.target.value)} />
      <button type="submit" className="btn main"><Icon name="plus" />{say('do.add')}</button>
      {offers.length > 0 && (
        <ul>
          {offers.map(({ number, name, year }) => (
            <li key={number}><button type="button" onClick={() => add([number])}><b>{number}</b> {name} <span className="muted">{year}</span></button></li>
          ))}
        </ul>
      )}
    </form>
  );
}

function SetRow({ set: { number, quantity, isBuilt, withSpares } }: { set: OwnedSet }) {
  const { say, catalogue, change, isSimple, zones, picking, project: { containers } } = useDesk();
  const known = catalogue.set(number);
  const set = (next: Partial<OwnedSet>) => change((now) => changedSet(now, number, next));
  const tick = (label: string, on: boolean, write: (on: boolean) => void) =>
    <input type="checkbox" checked={on} aria-label={`${label}, ${number}`} onChange={(event) => write(event.target.checked)} />;
  return (
    <tr>
      <td className="num">{number}</td>
      <td>{known?.name ?? <em className="fault">{say('sets.unknown')}</em>}</td>
      {!isSimple && <td className="num">{known?.year}</td>}
      <td>
        <Num value={quantity} least={1} most={1000} whole label={`${say('sets.quantity')}, ${number}`} onChange={(value) => set({ quantity: value })} />
      </td>
      <td>{tick(say('sets.built'), isBuilt, (on) => set({ isBuilt: on }))}</td>
      {!isSimple && <td>{tick(say('sets.spares'), withSpares, (on) => set({ withSpares: on }))}</td>}
      {zones.files && <td><IconButton name="pick" label={`${say('pick.title')}, ${number}`} off={!known || !containers.length} onPress={() => picking.show(number)} /></td>}
      <td><IconButton name="remove" label={`${say('do.remove')} ${number}`} onPress={() => change((now) => withoutSet(now, number))} /></td>
    </tr>
  );
}

export function SetsPanel() {
  const { say, project: { sets, withUsual }, change, isSimple, zones } = useDesk();
  const heads = (['number', 'name', 'year', 'quantity', 'built', 'spares'] as const).filter((one) => !isSimple || (one !== 'year' && one !== 'spares'));
  return (
    <>
      <AddSet />
      {(zones.files || withUsual) && (
        <Check label={say('sets.others')} checked={!!withUsual} onChange={(on) => change((now) => ({ ...now, withUsual: on || undefined }))} />
      )}
      {sets.length ? (
        <table>
          <thead>
            <Heads names={heads.map((one) => say(`sets.${one}`))} buttons={zones.files ? 2 : 1} />
          </thead>
          <tbody>{sets.map((set) => <SetRow key={set.number} set={set} />)}</tbody>
        </table>
      ) : <Empty>{say(withUsual ? 'sets.noNeed' : 'sets.none')}</Empty>}
    </>
  );
}
