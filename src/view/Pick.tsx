// The parts of a model to collect: one box a screen, its label large at the top, and what is to take in it.
import { useMemo, useState } from 'react';
import { useDesk } from '../controller/desk.ts';
import { type Picking, usePicking } from '../controller/picking.ts';
import { useShortcuts } from '../controller/shortcuts.ts';
import { useTinted } from '../controller/tinted.ts';
import type { Line, Load } from '../told/loads.ts';
import { tintName } from '../told/tint-name.ts';
import { Badge, markStyle } from './Badge.tsx';
import { PhotosBar } from './PhotosBar.tsx';
import { Paints, PickLine, type Pictures } from './PickLine.tsx';
import { Empty, Icon, IconButton } from './basics.tsx';

/** How many sets are offered. */
const OFFERED = 12;
/** The number of a set as a person says it: the end only tells its version. */
const plain = (number: string): string => number.replace(/-1$/, '');

/** Which model: one of the sets one has, any other, or a list of parts. */
function Choose({ picking: { openSet, openList } }: { picking: Picking }) {
  const { say, catalogue, project: { sets } } = useDesk();
  const [said, setSaid] = useState('');
  const offers = useMemo(
    () => (said.trim() ? catalogue.findSets(said, OFFERED) : sets.flatMap(({ number }) => catalogue.set(number) ?? [])),
    [said, sets, catalogue],
  );
  return (
    <main className="pick-choose">
      <p>{say('pick.which')}</p>
      <input type="text" value={said} placeholder={say('sets.add')} aria-label={say('sets.add')} enterKeyHint="search" onChange={(event) => setSaid(event.target.value)} />
      {!offers.length && said && <Empty>{say('sets.unknown')}</Empty>}
      <ul>
        {offers.map(({ number, name, year }) => (
          <li key={number}><button type="button" className="btn" onClick={() => openSet(number)}><b>{plain(number)}</b><span>{name}</span><span className="muted">{year}</span></button></li>
        ))}
      </ul>
      <p className="muted">{say('pick.list.why')}</p>
      <button type="button" className="btn" onClick={() => { void openList(); }}><Icon name="open" />{say('pick.list')}</button>
    </main>
  );
}

function PickBar({ picking: { model, leave } }: { picking: Picking }) {
  const { say, icon, print, root, picking: { close } } = useDesk();
  const isSet = model && !model.key.startsWith('list ');
  return (
    <header className="bar tidy-bar">
      {icon && <img src={icon} alt="YoBriX" />}
      <b className="grow">{model ? [isSet && plain(model.key), model.name].filter(Boolean).join(' · ') : say('pick.title')}</b>
      {isSet && <a className="btn" href={say('pick.guide.at', { set: plain(model.key) })} target="_blank" rel="noreferrer" title={say('pick.guide.why')}><Icon name="guide" />{say('pick.guide')}</a>}
      {model && <IconButton name="print" label={say('pick.print')} onPress={() => print(root)} />}
      {model && <IconButton name="set" label={say('pick.change')} onPress={leave} />}
      <IconButton name="close" label={say('table.close')} onPress={close} />
    </header>
  );
}

function Shelf({ picking: { loads, here, go, leftIn, taken, all, place } }: { picking: Picking }) {
  const { say } = useDesk();
  return (
    <div className="pick-shelf">
      <p><span>{say('pick.taken', { count: taken, all })}</span><span className="muted">{here && say('pick.box', { number: place + 1, count: loads.length })}</span></p>
      <progress max={all} value={taken} aria-label={say('pick.title')} />
      <nav aria-label={say('tidy.all')}>
        {loads.map((load, i) => (
          <button key={load.key} type="button" className={leftIn(load) ? undefined : 'done'} aria-current={load === here ? 'step' : undefined}
            aria-label={[load.code, load.name, !leftIn(load) && say('pick.done')].filter(Boolean).join(', ')} onClick={() => go(i)}>
            <Badge mark={load.mark} code={load.code} />
          </button>
        ))}
      </nav>
    </div>
  );
}

/** Those one is not at are only for the paper. */
function LoadShown({ load, isHere, picking, pictures }: { load: Load; isHere: boolean; picking: Picking; pictures: Pictures }) {
  return (
    <section className={`pick-load${isHere ? '' : ' away'}`}>
      <div className="pick-label" style={markStyle(load.mark)}><Badge mark={load.mark} code={load.code} /><div><h1>{load.name}</h1><p>{load.kind}</p></div></div>
      <ul>{load.lines.map((line) => <PickLine key={`${line.need.number} ${line.need.colour}`} line={line} isCase={load.isCase} picking={picking} pictures={pictures} />)}</ul>
    </section>
  );
}

/** What is not in the pile yet. */
function End({ picking: { lost, left, replaced, insteadOf, homeOf, restart } }: { picking: Picking }) {
  const { say, catalogue } = useDesk();
  const told = ({ need: { number, colour, quantity } }: Line) =>
    `${say('pick.times', { count: quantity })} ${catalogue.part(number)?.name ?? number}, ${tintName(colour, catalogue, say)} (${number})`;
  const listed = (title: string, lines: Line[], more?: (line: Line) => string) => lines.length > 0 && (
    <><h2>{title}</h2><ul>{lines.map((line) => <li key={`${line.need.number} ${line.need.colour}`}><Badge mark={undefined} code={line.code} /> {told(line)}{more?.(line)}</li>)}</ul></>
  );
  return (
    <section className="pick-end">
      <h1>{say(lost.length || left.length ? 'pick.almost' : 'pick.all')}</h1>
      {listed(say('pick.lostOnes'), lost)}
      {listed(say('pick.leftOnes'), left)}
      {listed(say('pick.replaced'), replaced, ({ need }) => {
        const by = insteadOf(need);
        return by && homeOf(by.number) ? ` → ${say('pick.times', { count: by.each * need.quantity })} ${by.number}, ${tintName(by.colour, catalogue, say)}` : '';
      })}
      <button type="button" className="btn" onClick={restart}>{say('tidy.again')}</button>
    </section>
  );
}

function Loads({ picking }: { picking: Picking }) {
  const { say, catalogue, photos, onFault } = useDesk();
  const { loads, insteads, here, place, leftIn, next, back } = picking;
  const parts = useMemo(
    () => [...loads.flatMap(({ lines }) => lines.map(({ need }) => need)), ...[...insteads.values()].flat()], [loads, insteads],
  );
  const { pictures, missing, photosLeft, getPhotos } = useTinted(parts, catalogue, photos ?? null, onFault);
  const colours = useMemo(() => [...new Set(parts.map(({ colour }) => colour))], [parts]);
  const left = here && leftIn(here);
  const after = loads.at(place + 1)?.code ?? say('pick.sum');
  return (
    <>
      <Shelf picking={picking} />
      <main key={place}>
        <Paints colours={colours} />
        {loads.map((load) => <LoadShown key={load.key} load={load} isHere={load === here} picking={picking} pictures={pictures} />)}
        {!here && <End picking={picking} />}
        <PhotosBar count={missing.length} left={photosLeft} onGet={getPhotos} />
      </main>
      <nav className="pick-go">
        <button type="button" className="btn" disabled={!place} onClick={back}>{say('tidy.back')}</button>
        <button type="button" className={`btn${left ? '' : ' main'}`} disabled={!here} onClick={next}>
          {left ? say('pick.skip', { count: left, next: after }) : say('pick.next', { next: after })}
        </button>
      </nav>
    </>
  );
}

export function Pick() {
  const desk = useDesk();
  const { say, root, picking: { close } } = desk;
  const picking = usePicking(desk);
  useShortcuts([
    { id: 'next', label: say('tidy.next'), run: picking.next, keys: 'arrowright', off: !picking.here },
    { id: 'back', label: say('tidy.back'), run: picking.back, keys: 'arrowleft', off: !picking.place },
    { id: 'close', label: say('table.close'), run: close, keys: 'escape' },
  ], root);
  return (
    <div className="pick tidy">
      <PickBar picking={picking} />
      {picking.isRead && (picking.model ? <Loads picking={picking} /> : <Choose picking={picking} />)}
    </div>
  );
}
