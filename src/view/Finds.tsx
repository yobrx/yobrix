// What a search shows, on the whole page: the picture of each part, and the box where it goes.
import { useMemo } from 'react';
import { useDesk } from '../controller/desk.ts';
import { findsOf, usePictures } from '../controller/finds.ts';
import { placeKey, placeOf } from '../model/plan/held.ts';
import type { Cell } from '../model/plan/types.ts';
import { placeLabel, sortTold } from '../told/labels.ts';
import { Badge } from './Badge.tsx';
import { Empty } from './basics.tsx';

/** The label of a place, with its sort under it and its name beside it. */
export function PlaceTold({ cell }: { cell: Cell }) {
  const { say, project: { containers } } = useDesk();
  const container = containers.find(({ id }) => id === cell.container);
  if (!container) return null;
  const { code, name, inside } = placeLabel(container, cell, containers);
  return (
    <span className="find-place">
      <span className="find-badge"><Badge mark={container.marks?.[cell.unit]} code={code} /><small>{sortTold(container, say)}</small></span>
      <span>{name}{inside && <small>{say('find.inside', { box: inside })}</small>}</span>
    </span>
  );
}

function Place({ cell }: { cell: Cell }) {
  const { zones, screen: { look, setQuery } } = useDesk();
  return (
    <button type="button" className="find-button" onClick={() => {
      look(placeOf(cell));
      // The search gives way to the cell, where the page shows it.
      if (zones.panels.includes('cell')) setQuery('');
    }}>
      <PlaceTold cell={cell} />
    </button>
  );
}

export function Finds({ found }: { found: Parameters<typeof findsOf>[1] }) {
  const { say, plan, catalogue, photos, onFault, project: { withUsual } } = useDesk();
  const finds = useMemo(() => findsOf(plan, found), [plan, found]);
  const pictures = usePictures(finds, catalogue, photos ?? null, onFault);
  if (!finds.parts.length && !finds.named.length) return <main><Empty>{say('page.notFound')}</Empty></main>;
  return (
    <main>
      {found.likely && finds.parts.length > 0 && <p className="muted">{say('find.likely')}</p>}
      <ul className="finds">
        {finds.parts.map(({ part: { number, name, quantity }, cells }) => (
          <li key={number}>
            <div className="find-picture">{pictures.has(number) && <img src={pictures.get(number)} alt="" />}</div>
            {cells.map((cell) => <Place key={placeKey(cell)} cell={cell} />)}
            {!cells.length && <p className="find-place muted">{say('parts.nowhere')}</p>}
            <p className="find-name">{name}</p>
            <p className="muted small">{number}{!withUsual && ` · ${say('print.times', { count: quantity })}`}</p>
          </li>
        ))}
      </ul>
      {finds.more > 0 && <Empty>{say('find.more', { count: finds.more })}</Empty>}
      {finds.named.length > 0 && (
        <section className="find-named">
          <h2>{say('find.named')}</h2>
          {finds.named.map((cell) => <Place key={placeKey(cell)} cell={cell} />)}
        </section>
      )}
    </main>
  );
}
