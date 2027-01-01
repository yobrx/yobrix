// A table to put away: its photo, where only the parts of one box are lit, and a button that goes to the next box.
import { useState } from 'react';
import { useDesk } from '../controller/desk.ts';
import type { Container } from '../model/containers/containers.ts';
import type { Mark } from '../model/containers/marks.ts';
import type { Cell } from '../model/plan/types.ts';
import type { Spot } from '../model/table/table.ts';
import type { Entry } from '../told/stops.ts';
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

/** A part, the number that it has in the catalogue, and what one does with it. What leaves the table with all its stop has no button. */
function Part({ entry: { seen, parts }, label, button, isPressed, onLook, onPress }: {
  entry: Entry<Spot>; label: string; button?: string; isPressed?: boolean; onLook?: () => void; onPress: () => void;
}) {
  return (
    <div className={`tidy-one${isPressed ? ' aside' : ''}`}>
      <Near spot={seen} label={label} onPress={onLook} />
      <small>{seen.parts.length ? parts.join(' + ') : '?'}</small>
      {button && <button type="button" className="btn" aria-pressed={isPressed} aria-label={`${button}, ${label}`} onClick={onPress}>{button}</button>}
    </div>
  );
}

/** What waits for its box: it comes back here, and at the end. */
function Asides() {
  const { say, table: { asides, settle } } = useDesk();
  if (!asides.length) return null;
  return (
    <section className="tidy-asides">
      <h2>{say('tidy.asides', { count: asides.length })}</h2>
      <div className="tidy-near">
        {asides.map(({ stop, entry }) => (
          <Part key={`${stop.key} ${entry.seen.id}`} entry={entry} label={stop.code} button={say('tidy.settle', { code: stop.code })} onPress={() => settle(entry)} />
        ))}
      </div>
    </section>
  );
}

function Guide({ onLook }: { onLook: (look: Look) => void }) {
  const { say, table } = useDesk();
  const { here, entries, stops, isLeft, next, back, canGoBack, choose, chosen, nameOf, edit, unseen, isWaiting, putAside } = table;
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
        {entries.map((entry, i) => (
          <Part key={entry.seen.id} entry={entry} label={say('tidy.part', { number: i + 1 })} button={here.cell ? say('tidy.aside') : undefined} isPressed={isWaiting(entry)}
            onPress={() => putAside(entry)} onLook={() => {
              choose(entry.seen);
              onLook(entry.seen);
            }} />
        ))}
      </div>
      {told
        ? <p className="tidy-told"><span>{told.parts.map(nameOf).join(' + ') || say('tidy.unknown')}</span><button type="button" className="btn" onClick={change}>{say('table.other')}</button></p>
        : <p className="muted">{say('tidy.tip')}</p>}
      {here.cell && entries.some(({ seen }) => !seen.isSure) && <p className="tidy-doubt">{say('tidy.doubt')}</p>}
      {later > 0 && <p className="muted">{say('tidy.then', { trip: here.trip, count: later })}</p>}
      <nav>
        <button type="button" className="btn" disabled={!canGoBack} onClick={back}>{say('tidy.back')}</button>
        <button type="button" className={`btn${unseen.count ? ' more' : ' main'}`} onClick={next}>
          {unseen.count ? say('tidy.more', { count: unseen.count }) : <><Icon name="check" />{say(here.cell ? 'tidy.next' : 'tidy.apartNext')}</>}
        </button>
      </nav>
      <Asides />
      <AllBoxes />
    </>
  );
}

function Here() {
  const { say, project: { containers }, table: { here, entries, stops, isLeft, count } } = useDesk();
  if (!here) return null;
  return (
    <div className="tidy-here">
      <progress max={stops.length} value={stops.filter((stop) => !isLeft(stop)).length} aria-label={say('tidy.title')} />
      <Badge mark={markOf(here, containers)} code={here.code} />
      <div aria-live="polite"><h1>{here.name}</h1><p className="muted">{here.kind}</p><p>{say('tidy.count', { count: entries.length })}</p><p className="muted">{say('tidy.left', { count, boxes: stops.filter(isLeft).length })}</p></div>
    </div>
  );
}

export function Tidy() {
  const { say, table: { table, isEditing, here, chosen, bare, open, restart, edit, asides, heap } } = useDesk();
  const [look, setLook] = useState<Look | null>(null);
  if (!table) {
    return <div className="tidy"><TidyBar /><main><Empty>{say('table.none')}<br />
      <button type="button" className="btn main" onClick={open}><Icon name="photo" />{say('table.open')}</button></Empty></main></div>;
  }
  const isOver = !here && !isEditing;
  return (
    <div className="tidy">
      <TidyBar />
      {isOver && table.spots.length > 0 && <main><Empty><strong>{say(asides.length ? 'tidy.almost' : 'tidy.done')}</strong>{heap > 0 && <p>{say('tidy.heap', { count: heap })}</p>}{bare && !asides.length && <img src={bare} alt="" />}<button type="button" className="btn" onClick={restart}>{say('tidy.again')}</button></Empty><Asides /></main>}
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
