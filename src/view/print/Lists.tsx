// The lists to print: where each part goes, by number, set by set or place by place.
import type { ReactNode } from 'react';
import { useDesk } from '../../controller/desk.ts';
import type { Cell } from '../../model/plan/types.ts';
import { listByPlace, type ListLine } from '../../model/print/lists.ts';
import { codeOf, titleOf } from '../../told/labels.ts';
import { Badge } from '../Badge.tsx';
import { Picture } from './Sheets.tsx';

/** How large a picture is in a list, in millimetres. */
const SIDE = 6.5;

function Place({ of }: { of: Cell }) {
  const { project: { containers } } = useDesk();
  const container = containers.find(({ id }) => id === of.container);
  if (!container) return null;
  return <Badge mark={container.marks?.[of.unit]} code={codeOf(container, of.unit, of) || container.name} />;
}

/** What is to sort now and, when sets stay built, what there will be with them. */
function Quantity({ now, all }: { now: number; all: number }) {
  return <b className={`quantity${now ? '' : ' later'}`}>{now === all ? now : `${now} / ${all}`}</b>;
}

const Lines = ({ of }: { of: ListLine[] }) => (
  <ul className="lines">
    {of.map(({ part, name, now, all, places }) => (
      <li key={part}>
        <Picture of={[part]} name="" side={SIDE} />
        <p><b>{part}</b> {name}</p>
        <Quantity now={now} all={all} />
        <span className="places">{places.length ? places.map((cell) => <Place key={`${cell.container} ${cell.unit}.${cell.cell}`} of={cell} />) : '—'}</span>
      </li>
    ))}
  </ul>
);

/** `told`: what to know to read it. */
export const List = ({ title, told, children }: { title: string; told?: string; children: ReactNode }) => {
  const { say, project } = useDesk();
  return (
    <article className="list">
      <h1>{title}</h1>
      <p className="muted">{project.name} · {told ?? say('print.quantities')}{project.withUsual && ` ${say('print.usual')}`}</p>
      {children}
      <p className="muted small">{say('page.credit')}</p>
    </article>
  );
};

export function ListByNumber() {
  const { say, printing: { ready } } = useDesk();
  return <List title={say('print.byNumber')}><Lines of={ready?.lines ?? []} /></List>;
}

export function ListBySet() {
  const { say, printing: { ready } } = useDesk();
  const sets = ready?.sets ?? [];
  const nameOf = ({ set, info }: typeof sets[number]) => `${set.number} · ${info?.name ?? say('sets.unknown')}`;
  return (
    <List title={say('print.bySet')}>
      <ul className="index">{sets.map((one) => <li key={one.set.number}>{nameOf(one)}{one.set.isBuilt && ` · ${say('print.built')}`}</li>)}</ul>
      {sets.map((one) => (
        <section key={one.set.number}>
          <h2>{nameOf(one)}
            <small>{[
              say('cell.pieces', { count: one.lines.reduce((sum, { all }) => sum + all, 0) }),
              ...(one.set.quantity > 1 ? [say('print.copies', { count: one.set.quantity })] : []),
              ...(one.set.isBuilt ? [say('print.built')] : []),
            ].join(' · ')}</small>
          </h2>
          <Lines of={one.lines} />
        </section>
      ))}
    </List>
  );
}

export function ListByPlace() {
  const { say, plan, project: { containers }, printing: { ready } } = useDesk();
  const places = ready ? listByPlace(ready.contents, plan, containers) : [];
  return (
    <List title={say('print.byPlace')}>
      {places.map((filled) => {
        const { cell, parts } = filled;
        const container = containers.find(({ id }) => id === cell.container);
        if (!container) return null;
        const sum = (which: 'now' | 'all') => parts.reduce((total, one) => total + one[which], 0);
        return (
          <section key={`${cell.container} ${cell.unit}.${cell.cell}`} className="of-place">
            <h2><Place of={cell} />{titleOf({ container, unit: cell.unit, filled }).name}<small>{say('print.sums', { now: sum('now'), all: sum('all') })}</small></h2>
            <ul className="things">
              {parts.map(({ part, name, now, all }) => (
                <li key={part}><Picture of={[part]} name="" side={SIDE} /><p><Quantity now={now} all={all} /> {name} <span className="muted">{part}</span></p></li>
              ))}
            </ul>
          </section>
        );
      })}
    </List>
  );
}
