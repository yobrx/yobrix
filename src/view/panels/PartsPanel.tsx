// The parts of the collection, and where each one goes. What is searched above sorts them out.
import { useMemo } from 'react';
import { useDesk } from '../../controller/desk.ts';
import { compareNumbers } from '../../model/order.ts';
import { placeKey, placeOf } from '../../model/plan/held.ts';
import { placesOf } from '../../model/plan/places.ts';
import { nameOf } from '../../told/plan.ts';
import { Empty, Heads } from '../basics.tsx';

/** A page draws thousands of rows badly, and nobody reads them. */
const ROWS = 300;

export function PartsPanel() {
  const { say, found, collection, plan, project: { containers }, screen: { look } } = useDesk();
  const places = useMemo(() => placesOf(plan), [plan]);
  const shown = found?.parts ?? collection.parts;
  const parts = useMemo(() => shown.toSorted((a, b) => compareNumbers(a.number, b.number)), [shown]);
  if (!parts.length) return <Empty>{say(found ? 'page.notFound' : 'parts.none')}</Empty>;
  return (
    <>
      <table>
        <thead><Heads names={(['number', 'name', 'category', 'quantity', 'places'] as const).map((one) => say(`parts.${one}`))} /></thead>
        <tbody>
          {parts.slice(0, ROWS).map(({ number, name, category, quantity }) => (
            <tr key={number}>
              <td className="num">{number}</td><td>{name}</td><td>{category}</td><td className="num">{quantity}</td>
              <td>
                {places.get(number)?.map((cell) => (
                  <button key={placeKey(cell)} type="button" className="link" onClick={() => look(placeOf(cell))}>
                    {nameOf(cell, containers, say)}
                  </button>
                )) ?? <span className="muted">{say('parts.nowhere')}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {parts.length > ROWS && <Empty>{say('parts.more', { count: parts.length - ROWS })}</Empty>}
    </>
  );
}
