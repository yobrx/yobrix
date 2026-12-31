// The parts of a model, collected box after box: which box one is at, what is taken, and what is not found.
import { useEffect, useMemo, useState } from 'react';
import { type KeptPicking, NO_PICKING, type Ticks, chooseList, keepPicking, keptPicking } from '../browser/picking-files.ts';
import { type Instead, insteadsFrom } from '../model/picking/instead.ts';
import { type Model, type Need, modelIn, modelOf, needKey } from '../model/picking/needs.ts';
import { homesOf } from '../model/plan/homes.ts';
import { type Line, type Load, loadsOf } from '../told/loads.ts';
import type { Desk } from './desk.ts';

const DONE = 'done';
const LOST = 'lost';
const NOTHING: Need[] = [];
const NO_TICKS: Ticks = {};
const NONE_ALIKE: ReadonlyMap<string, string[]> = new Map();

/** What was kept, then each change of it. Null while it is read. */
function useKept(onFault: (error: unknown) => void) {
  const [held, setHeld] = useState<KeptPicking | null>(null);
  // A browser that keeps nothing starts with nothing.
  useEffect(() => { keptPicking().then(setHeld, () => setHeld(NO_PICKING)); }, []);
  const hold = (next: KeptPicking) => {
    setHeld(next);
    keepPicking(next).catch(onFault);
  };
  return { held, hold };
}

/** Opens the set that one asked for, once what was kept is read. */
function useAsked({ picking: { asked }, catalogue, tell, say, onFault }: Desk, isRead: boolean, open: (model: Model) => void) {
  useEffect(() => {
    if (!asked || !isRead) return;
    modelOf(asked, catalogue).then((model) => (model ? open(model) : tell(say('tell.unknownSets', { sets: asked }), true)), onFault);
  }, [asked, isRead, catalogue]);
}

/** Where each part is, and what can take its place. */
function useLoads({ project, plan, catalogue, collection, say }: Desk, needs: Need[]) {
  const [alike, setAlike] = useState(NONE_ALIKE);
  useEffect(() => { catalogue.alike().then(setAlike, () => undefined); }, [catalogue]);
  const homes = useMemo(() => homesOf({ project, plan, catalogue }), [project, plan, catalogue]);
  const loads = useMemo(() => loadsOf(needs, homes, project.containers, say), [needs, homes, project.containers, say]);
  const insteads = useMemo(() => {
    const of = insteadsFrom(catalogue, collection.parts, needs, alike);
    return new Map(needs.map((need) => [needKey(need), of(need).filter(({ number }) => homes.isKnown(number))]));
  }, [catalogue, collection, needs, alike, homes]);
  const owned = useMemo(() => new Map(collection.parts.map(({ number, colours }) => [number, colours])), [collection]);
  return {
    loads, insteads, homeOf: homes.homeOf,
    /** How many of them the sets do not have. With usual parts, nobody knows. */
    lackOf: ({ number, colour, quantity }: Need) => (project.withUsual ? 0 : Math.max(0, quantity - (owned.get(number)?.get(colour) ?? 0))),
  };
}

export type Picking = ReturnType<typeof usePicking>;
export function usePicking(desk: Desk) {
  const { catalogue, say, tell, onFault } = desk;
  const { held, hold } = useKept(onFault);
  const model = held?.model ?? null;
  const { loads, ...told } = useLoads(desk, model?.needs ?? NOTHING);
  const open = (next: Model) => { if (held && next.key !== held.model?.key) hold({ ...held, model: next, at: null }); };
  useAsked(desk, held !== null, open);
  const ticks = (model && held?.ticks[model.key]) ?? NO_TICKS;
  const place = held?.at === LOST ? loads.length : Math.max(0, loads.findIndex(({ key }) => key === held?.at));
  const go = (to: number) => { if (held) hold({ ...held, at: loads[to]?.key ?? LOST }); };
  const tickOf = (need: Need): string | undefined => ticks[needKey(need)];
  const lines = loads.flatMap((load) => load.lines);
  const write = (next: Ticks) => { if (held && model) hold({ ...held, ticks: { ...held.ticks, [model.key]: next } }); };
  const tick = (need: Need, said: string | undefined) => {
    const { [needKey(need)]: _, ...others } = ticks;
    write(said ? { ...others, [needKey(need)]: said } : others);
  };
  const isTaken = ({ need }: Line) => !!tickOf(need) && tickOf(need) !== LOST;
  const count = (all: Line[]) => all.reduce((sum, { need }) => sum + need.quantity, 0);
  return {
    ...told, isRead: held !== null, model, loads, place,
    /** Null once all the boxes were seen. */
    here: loads.at(place) ?? null,
    all: count(lines), taken: count(lines.filter(isTaken)),
    leftIn: (load: Load) => load.lines.filter(({ need }) => !tickOf(need)).length,
    isTaken: (need: Need) => tickOf(need) === DONE,
    isLost: (need: Need) => !!tickOf(need) && tickOf(need) !== DONE,
    /** What was taken in its place. */
    insteadOf: (need: Need): Instead | undefined => told.insteads.get(needKey(need))?.find((one) => needKey(one) === tickOf(need)),
    lost: lines.filter(({ need }) => tickOf(need) === LOST), left: lines.filter(({ need }) => !tickOf(need)),
    replaced: lines.filter(({ need }) => tickOf(need) && tickOf(need) !== LOST && tickOf(need) !== DONE),
    take: (need: Need) => tick(need, tickOf(need) === DONE ? undefined : DONE),
    lose: (need: Need) => tick(need, tickOf(need) && tickOf(need) !== DONE ? undefined : LOST),
    replace: (need: Need, by: Instead) => tick(need, tickOf(need) === needKey(by) ? LOST : needKey(by)),
    go, next: () => go(Math.min(loads.length, place + 1)), back: () => go(Math.max(0, place - 1)),
    restart: () => { if (held && model && window.confirm(say('ask.pick'))) hold({ ...held, at: null, ticks: { ...held.ticks, [model.key]: {} } }); },
    openSet: (number: string) => { modelOf(number, catalogue).then((found) => { if (found) open(found); }, onFault); },
    openList: async () => {
      const file = await chooseList();
      if (!file) return;
      try {
        open(modelIn(await file.text(), file.name.replace(/\.csv$/i, ''), catalogue));
      } catch {
        tell(say('pick.wrong'), true);
      }
    },
    /** Another model: how far one is with this one stays. */
    leave: () => { if (held) hold({ ...held, model: null, at: null }); },
  };
}
