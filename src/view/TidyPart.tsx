// Which part is in a circle: one looks for it, and its box is told before one chooses.
import { useMemo, useState } from 'react';
import { useDesk } from '../controller/desk.ts';
import { usePictures } from '../controller/finds.ts';
import type { Spot } from '../model/table/table.ts';
import { PlaceTold } from './Finds.tsx';
import { Near } from './TidyPhoto.tsx';
import { Empty, IconButton } from './basics.tsx';

/** What one press makes a circle larger by. */
const LARGER = 1.25;

export function TidyPart({ spot }: { spot: Spot }) {
  const { say, catalogue, photos, onFault, table: { offered, name, resize, remove, choose, nameOf } } = useDesk();
  const [said, setSaid] = useState('');
  const parts = useMemo(() => offered(said), [said]);
  const pictures = usePictures({ parts }, catalogue, photos ?? null, onFault);
  return (
    <section className="tidy-part">
      <div className="tidy-told">
        <Near spot={spot} label={say('table.which')} />
        <span>{spot.parts.map(nameOf).join(' + ') || say('table.which')}</span>
        <IconButton name="less" label={say('table.smaller')} onPress={() => resize(spot, 1 / LARGER)} />
        <IconButton name="plus" label={say('table.wider')} onPress={() => resize(spot, LARGER)} />
        <IconButton name="remove" label={say('table.remove')} onPress={() => remove(spot)} />
        <IconButton name="close" label={say('do.close')} onPress={() => choose(null)} />
      </div>
      <input type="text" value={said} placeholder={say('page.search')} aria-label={say('page.search')} enterKeyHint="search" onChange={(event) => setSaid(event.target.value)} />
      {!parts.length && <Empty>{say(said ? 'page.notFound' : 'table.search')}</Empty>}
      <ul>
        {parts.map(({ part, cells: [cell] }) => (
          <li key={part.number}>
            <button type="button" onClick={() => name(spot, part.number)}>
              <span className="find-picture">{pictures.has(part.number) && <img src={pictures.get(part.number)} alt="" />}</span>
              <span><b>{part.name}</b><small className="muted">{part.number}</small></span>
              {cell ? <PlaceTold cell={cell} /> : <span className="muted">{say('parts.nowhere')}</span>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
