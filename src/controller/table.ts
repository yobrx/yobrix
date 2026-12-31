// A table to put away: its photo, what is on it, and the box one is at. It is no part of the project: the browser keeps it apart.
import { useEffect, useMemo, useRef, useState } from 'react';
import { type KeptTable, bareTable, chooseTableFiles, developed, isPhoto, keepTable, keptTable, photoWritten } from '../browser/table-files.ts';
import { notOwned } from '../model/parts/parts.ts';
import type { Container } from '../model/containers/containers.ts';
import { pieceOf } from '../model/plan/items.ts';
import { likelyCell } from '../model/plan/kin.ts';
import { placesOf } from '../model/plan/places.ts';
import type { Cell } from '../model/plan/types.ts';
import { ProjectError } from '../model/project/reader.ts';
import {
  type Spot, type Table, awayKey, emptyTable, named, putAwayFrom, readTable, resized, setAside, spotAt, takenBack, withSpot, withoutSpot,
} from '../model/table/table.ts';
import { type Entry, type Stop, UNKNOWN, stopsOf } from '../told/stops.ts';
import type { Around } from './desk.ts';
import { type Finds, findsOf } from './finds.ts';
import { foundOf } from './found.ts';
import { whyOf } from './messages.ts';
import { useUnseen } from './unseen.ts';
import type { Work } from './work.ts';

type Tell = (text: string, isFault?: boolean) => void;
/** How many parts are offered for a circle. */
const OFFERED = 12;

const keysIn = ({ seen, parts }: Entry<Spot>): string[] => parts.map((part) => awayKey(seen, part));
const keysOf = (stop: Stop<Spot>): string[] => stop.entries.flatMap(keysIn);

/** The cell of a part. One that the plan does not know goes with those like it, which is not sure. */
function useHomes({ project, plan, catalogue }: Work) {
  return useMemo(() => {
    const places = placesOf(plan);
    return {
      isKnown: (number: string) => places.has(number),
      homeOf: (number: string): Cell | null => {
        const part = places.has(number) ? undefined : catalogue.part(number);
        return places.get(number)?.[0] ?? (part ? likelyCell(plan.cells, project, part.category, pieceOf(notOwned(part))) : null);
      },
    };
  }, [project, plan, catalogue]);
}

/** What one chose: a photo, what an assistant wrote, or both; without a photo, that of before. */
async function openedFrom(files: File[], before: KeptTable | null): Promise<KeptTable | null> {
  const written = files.find((file) => !isPhoto(file));
  const given = written && JSON.parse(await written.text()) as { photo?: unknown };
  const photo = files.find(isPhoto) ?? (typeof given?.photo === 'string' ? photoWritten(given.photo) : null) ?? before?.photo;
  if (!photo) return null;
  const made = await developed(photo);
  return { photo: made.photo, table: given ? readTable(given, made) : emptyTable(made) };
}

/** The address of the photo, for as long as it is shown. */
function useAddress(photo: Blob | undefined): string {
  const [address, setAddress] = useState('');
  useEffect(() => {
    setAddress('');
    if (!photo) return undefined;
    const made = URL.createObjectURL(photo);
    setAddress(made);
    return () => URL.revokeObjectURL(made);
  }, [photo]);
  return address;
}

/** The photo without the parts: made once their circles are right, and again when one changes. */
function useBare(held: KeptTable | null, isWanted: boolean, onFault: (error: unknown) => void): string {
  const [bare, setBare] = useState<Blob>();
  const circles = held?.table.spots.map(({ x, y, reach }) => [x, y, reach].join()).join(' ');
  useEffect(() => {
    if (!held || !isWanted) return undefined;
    let isStill = true;
    setBare(undefined);
    bareTable(held.photo, held.table, () => isStill).then((made) => { if (isStill && made) setBare(made); }, onFault);
    return () => { isStill = false; };
  }, [held?.photo, circles, isWanted]);
  return useAddress(bare);
}

/** Reads what was kept the first time one looks, then keeps each change. */
function useKeptTable(isShown: boolean, onFault: (error: unknown) => void) {
  const [held, setHeld] = useState<KeptTable | null>(null);
  const isRead = useRef(false);
  useEffect(() => {
    if (!isShown || isRead.current) return;
    isRead.current = true;
    // A browser that keeps nothing starts with an empty table.
    keptTable().then((found) => { if (found) setHeld((now) => now ?? found); }, () => undefined);
  }, [isShown]);
  const hold = (next: KeptTable | null) => {
    setHeld(next);
    keepTable(next).catch(onFault);
  };
  return { held, hold };
}

/** The box one is at, and the way through the others. */
function useStops(
  homeOf: (part: string) => Cell | null, containers: Container[], say: Around['say'], table: Table | null, setTable: (next: Table) => void,
) {
  const stops = useMemo(() => (table ? stopsOf(table.spots, homeOf, containers, say) : []), [table?.spots, homeOf, containers, say]);
  const [at, setAt] = useState<string | null>(null);
  /** What each press put away, the last one last. */
  const [past, setPast] = useState<{ at: string; keys: string[] }[]>([]);
  const away = new Set(table?.away);
  const aside = new Set(table?.aside);
  const isWaiting = (entry: Entry<Spot>) => keysIn(entry).every((key) => away.has(key) || aside.has(key));
  const isLeft = (stop: Stop<Spot>) => !stop.entries.every(isWaiting);
  const left = stops.filter(isLeft);
  const here = left.find(({ key }) => key === at) ?? left[0] ?? null;
  const entries = here?.entries.filter((entry) => keysIn(entry).some((key) => !away.has(key))) ?? [];
  const unseen = useUnseen(here?.key, entries.filter((entry) => !isWaiting(entry)).map(({ seen }) => seen.id));
  return {
    stops, here, isLeft,
    /** Nothing of this circle is still on the table. */
    isGone: (spot: Spot) => (spot.parts.length ? spot.parts : [UNKNOWN]).every((part) => away.has(awayKey(spot, part))),
    /** What is still on the table for this box. */
    entries, unseen, isWaiting,
    /** What waits for its box, whichever it is. */
    asides: stops.flatMap((stop) => stop.entries.filter((entry) => keysIn(entry).some((key) => aside.has(key)))
      .map((entry) => ({ stop, entry }))),
    /** How many parts are still on the table. */
    count: stops.flatMap(keysOf).filter((key) => !away.has(key)).length,
    putAside: (entry: Entry<Spot>) => {
      if (table) setTable((isWaiting(entry) ? takenBack : setAside)(table, keysIn(entry)));
    },
    settle: (entry: Entry<Spot>) => { if (table) setTable(putAwayFrom(table, keysIn(entry))); },
    /** Nothing is put away before each part was seen: the first press shows those that are left. */
    next: () => {
      if (!table || !here || unseen.showNext()) return;
      const keys = keysOf(here).filter((key) => !away.has(key) && !aside.has(key));
      const later = stops.slice(stops.indexOf(here) + 1).find(isLeft);
      setPast([...past, { at: here.key, keys }]);
      setAt(later?.key ?? null);
      setTable(putAwayFrom(table, keys));
    },
    canGoBack: past.length > 0,
    back: () => {
      const last = past.at(-1);
      if (!table || !last) return;
      setPast(past.slice(0, -1));
      setAt(last.at);
      setTable(takenBack(table, last.keys));
    },
    /** Goes to a box; one that was done is to do again. */
    goTo: (stop: Stop<Spot>) => {
      setAt(stop.key);
      if (table && !isLeft(stop)) setTable(takenBack(table, keysOf(stop)));
    },
    restart: () => {
      setPast([]);
      setAt(null);
      if (table) setTable({ ...table, away: [], aside: [] });
    },
    forget: () => {
      setPast([]);
      setAt(null);
    },
  };
}

/** `others`: the usual words, as the search takes them. */
export function useTable(work: Work, { say }: Pick<Around, 'say'>, others: Parameters<typeof foundOf>[3], tell: Tell) {
  const [isShown, setShown] = useState(false);
  const [isEditing, setEditing] = useState(false);
  const [chosen, setChosen] = useState<number | null>(null);
  const onFault = (error: unknown) => tell(error instanceof ProjectError || error instanceof SyntaxError
    ? say('table.wrong') : say('tell.fault', { why: whyOf(error) }), true);
  const { held, hold } = useKeptTable(isShown, onFault);
  const { catalogue, plan, project, collection } = work;
  const { homeOf, isKnown } = useHomes(work);
  const kept = held?.table;
  const table = useMemo((): Table | null => {
    if (!kept) return null;
    return { ...kept, spots: kept.spots.map((spot) => ({ ...spot, isSure: spot.isSure && spot.parts.every(isKnown) })) };
  }, [kept, isKnown]);
  const setTable = (next: Table) => { if (held) hold({ ...held, table: next }); };
  const way = useStops(homeOf, project.containers, say, table, setTable);

  const take = async () => {
    const files = await chooseTableFiles();
    if (!files.length || (table?.spots.length && !window.confirm(say('ask.table')))) return;
    const opened = await openedFrom(files, held);
    if (!opened) return tell(say('table.noPhoto'), true);
    way.forget();
    setChosen(null);
    setEditing(!opened.table.spots.length);
    hold(opened);
  };
  /** The parts that were named last: often the next one too. */
  const recent = (): Finds['parts'] => {
    const numbers = new Set(table?.spots.toReversed().flatMap(({ parts }) => parts));
    return [...numbers].slice(0, OFFERED).flatMap((number) => {
      const part = catalogue.part(number);
      const cell = homeOf(number);
      return part ? [{ part: notOwned(part), cells: cell ? [cell] : [] }] : [];
    });
  };
  /** What nobody has is looked for too: it goes with what is like it. */
  const found = (said: string): Finds['parts'] =>
    findsOf(plan, foundOf({ project: { ...project, withUsual: true }, plan, collection }, catalogue, said, others)).parts
      .toSorted((one, other) => Number(!one.cells.length) - Number(!other.cells.length)).slice(0, OFFERED);
  return {
    ...way, isShown, isEditing, table, address: useAddress(held?.photo), bare: useBare(held, isShown && !isEditing, onFault),
    /** The circle that is looked at. */
    chosen: table?.spots.find(({ id }) => id === chosen) ?? null,
    show: () => setShown(true),
    close: () => setShown(false),
    open: () => { take().catch(onFault); },
    edit: (on: boolean) => {
      setEditing(on);
      setChosen(null);
    },
    choose: (spot: Spot | null) => setChosen(spot?.id ?? null),
    /** A press on the photo while one corrects it: takes the circle that is there, or adds one. */
    press: (x: number, y: number, least: number) => {
      if (!table) return;
      const there = spotAt(table, x, y, least);
      const next = there ? table : withSpot(table, x, y);
      if (!there) setTable(next);
      setChosen((there ?? next.spots.at(-1))?.id ?? null);
    },
    name: (spot: Spot, part: string) => {
      if (table) setTable(named(table, spot.id, part));
      setChosen(null);
    },
    resize: (spot: Spot, times: number) => { if (table) setTable(resized(table, spot.id, times)); },
    remove: (spot: Spot) => {
      if (table) setTable(withoutSpot(table, spot.id));
      setChosen(null);
    },
    offered: (said: string): Finds['parts'] => (said.trim() ? found(said) : recent()),
    nameOf: (part: string): string => catalogue.part(part)?.name ?? part,
  };
}
