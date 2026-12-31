// A table to put away: its photo, where only the parts of one box are lit, and a button that goes to the next box.
import { useState } from 'react';
import { useDesk } from '../controller/desk.ts';
import type { Container } from '../model/containers/containers.ts';
import type { Mark } from '../model/containers/marks.ts';
import type { Cell } from '../model/plan/types.ts';
import { Badge } from './Badge.tsx';
import { TidyPart } from './TidyPart.tsx';
import { type Look, Near, TidyPhoto } from './TidyPhoto.tsx';
import { Empty, Icon, IconButton } from './basics.tsx';

const UNKNOWN: Mark = { colour: 'orange' };
const markOf = ({ cell }: { cell: Cell | null }, containers: Container[]): Mark | undefined =>
  (cell ? containers.find(({ id }) => id === cell.container)?.marks?.[cell.unit] : UNKNOWN);

function TidyBar() {
  const { say, icon, table: { table, isEditing, edit, open, close } } = useDesk();
  return (
    <header className="bar tidy-bar">
      {icon && <img src={icon} alt="YoBriX" />}
      <b className="grow">{say('tidy.title')}</b>
      {table && <button type="button" className={`btn${isEditing ? ' main' : ''}`} aria-pressed={isEditing} onClick={() => edit(!isEditing)}><Icon name="pen" />{say('table.correct')}</button>}
      <button type="button" className="btn" title={say('table.open')} aria-label={say('table.open')} onClick={open}><Icon name="photo" /><span>{say('table.open')}</span></button>
      <IconButton name="close" label={say('table.close')} onPress={close} />
    </header>
  );
}

/** What each box is called, and whether it is done. */
function AllBoxes() {
  const { say, project: { containers }, table: { stops, here, isLeft, goTo, restart } } = useDesk();
  const trips = [...new Set(stops.map(({ trip }) => trip))];
  return (
    <details className="tidy-all">
      <summary>{say('tidy.all')}</summary>
      {trips.map((trip) => (
        <section key={trip}>
          <h2>{trip}</h2>
          {stops.filter((stop) => stop.trip === trip).map((stop) => (
            <button key={stop.key} type="button" className={isLeft(stop) ? undefined : 'done'} aria-current={stop === here ? 'step' : undefined}
              aria-label={[stop.code, stop.name, !isLeft(stop) && say('tidy.away')].filter(Boolean).join(', ')} onClick={() => goTo(stop)}>
              <Badge mark={markOf(stop, containers)} code={stop.code} />
            </button>
          ))}
        </section>
      ))}
      <button type="button" className="btn" onClick={restart}>{say('tidy.again')}</button>
    </details>
  );
}

function Guide({ onLook }: { onLook: (look: Look) => void }) {
  const { say, table: { here, entries, stops, isLeft, next, back, canGoBack, choose, chosen, nameOf, edit } } = useDesk();
  if (!here) return null;
  const told = entries.find(({ seen }) => seen === chosen)?.seen;
  const later = stops.filter((stop) => stop.trip === here.trip && stop !== here && isLeft(stop)).length;
  const change = () => {
    edit(true);
    choose(told ?? null);
  };
  return (
    <>
      <div className="tidy-near">
        {entries.map(({ seen }, i) => (
          <Near key={seen.id} spot={seen} label={say('tidy.part', { number: i + 1 })} onPress={() => {
            choose(seen);
            onLook(seen);
          }} />
        ))}
      </div>
      {told
        ? <p className="tidy-told"><span>{told.parts.map(nameOf).join(' + ') || say('tidy.unknown')}</span><button type="button" className="btn" onClick={change}>{say('table.other')}</button></p>
        : <p className="muted">{say('tidy.tip')}</p>}
      {entries.some(({ seen }) => !seen.isSure) && <p className="tidy-doubt">{say('tidy.doubt')}</p>}
      {later > 0 && <p className="muted">{say('tidy.then', { trip: here.trip, count: later })}</p>}
      <nav>
        <button type="button" className="btn" disabled={!canGoBack} onClick={back}>{say('tidy.back')}</button>
        <button type="button" className="btn main" onClick={next}><Icon name="check" />{say('tidy.next')}</button>
      </nav>
      <AllBoxes />
    </>
  );
}

function Here() {
  const { say, project: { containers }, table: { here, entries, stops, isLeft } } = useDesk();
  if (!here) return null;
  return (
    <div className="tidy-here">
      <progress max={stops.length} value={stops.filter((stop) => !isLeft(stop)).length} aria-label={say('tidy.title')} />
      <Badge mark={markOf(here, containers)} code={here.code} />
      <div aria-live="polite"><h1>{here.name}</h1><p className="muted">{here.kind}</p><p>{say('tidy.count', { count: entries.length })}</p></div>
    </div>
  );
}

export function Tidy() {
  const { say, table: { table, isEditing, here, chosen, bare, open, restart, edit } } = useDesk();
  const [look, setLook] = useState<Look | null>(null);
  if (!table) {
    return <div className="tidy"><TidyBar /><main><Empty>{say('table.none')}<br />
      <button type="button" className="btn main" onClick={open}><Icon name="photo" />{say('table.open')}</button></Empty></main></div>;
  }
  const isOver = !here && !isEditing;
  return (
    <div className="tidy">
      <TidyBar />
      {isOver && table.spots.length > 0 && <main><Empty><strong>{say('tidy.done')}</strong>{bare && <img src={bare} alt="" />}<button type="button" className="btn" onClick={restart}>{say('tidy.again')}</button></Empty></main>}
      {isOver && !table.spots.length && <main><Empty>{say('table.empty')}<br /><button type="button" className="btn main" onClick={() => edit(true)}>{say('table.correct')}</button></Empty></main>}
      {!isOver && (
        <main className="tidy-work">
          {!isEditing && <Here />}
          <TidyPhoto look={look} onLook={setLook} key={isEditing ? 'all' : here?.key} />
          <div className="tidy-side">
            {!isEditing && <Guide onLook={setLook} />}
            {isEditing && (chosen ? <TidyPart key={chosen.id} spot={chosen} /> : <><p className="note">{say('table.how')}</p>{here && <button type="button" className="btn main" onClick={() => edit(false)}>{say('table.start')}</button>}</>)}
          </div>
        </main>
      )}
    </div>
  );
}
