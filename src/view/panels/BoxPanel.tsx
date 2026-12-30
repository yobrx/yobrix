// A box: what is written on it and its colour, then the size and the number of all those of its kind.
import { useDesk } from '../../controller/desk.ts';
import type { Container, Size } from '../../model/containers/containers.ts';
import { unitName } from '../../model/containers/names.ts';
import { carriedIn, unitKey } from '../../model/containers/nesting.ts';
import { spotsIn } from '../../model/containers/layout.ts';
import { COLOURS, type Mark, SHADES, SYMBOLS } from '../../model/containers/marks.ts';
import { changedContainer, marked, packed, renamed } from '../../model/project/changes.ts';
import { nameWithCode, nameWithoutCode } from '../../model/project/moves.ts';
import { unitLabel } from '../../told/labels.ts';
import { Badge } from '../Badge.tsx';
import { Check, Empty, Field, Icon, Num, Text } from '../basics.tsx';
import { Fine } from '../Fine.tsx';

const CUBIC_MM = 1e6;
const SIDES = ['length', 'width', 'height'] as const;
const NO_SIZE: Size = { length: 0, width: 0, height: 0 };

function MarkFields({ container, unit }: { container: Container; unit: number }) {
  const { say, change } = useDesk();
  const mark = container.marks?.[unit] ?? {};
  const set = (next: Partial<Mark>) => change((now) => marked(now, container.id, unit, next));
  return (
    <>
      <Field label={say('box.colour')}>
        <select value={mark.colour ?? ''} onChange={(event) => set({ colour: COLOURS.find((one) => one === event.target.value) })}>
          <option value="">{say('colour.none')}</option>
          {COLOURS.map((one) => <option key={one} value={one}>{say(`colour.${one}`)}</option>)}
        </select>
      </Field>
      <Field label={say('box.symbol')}>
        <select value={mark.symbol ?? ''} onChange={(event) => set({ symbol: SYMBOLS.find((one) => one === event.target.value) })}>
          <option value="">{say('symbol.none')}</option>
          {SYMBOLS.map((one) => <option key={one} value={one}>{say(`symbol.${one}`)}</option>)}
        </select>
      </Field>
      <Fine>
        <Field label={say('box.shade')}>
          <Num value={mark.shade ?? null} least={1} most={SHADES} whole onChange={(shade) => set({ shade })}
            onEmpty={() => set({ shade: undefined })} />
        </Field>
        <Check label={say('box.pale')} checked={!!mark.isPale} onChange={(on) => set({ isPale: on || undefined })} />
      </Fine>
    </>
  );
}

/** The larger box where this one is carried. One that is in another, or that carries some, is not asked. */
function PackedField({ container, unit }: { container: Container; unit: number }) {
  const { say, change, project: { containers } } = useDesk();
  const own = { container: container.id, unit };
  if (carriedIn(containers).has(unitKey(own))) return null;
  const hosts = containers.filter(({ cells, litres }) => cells === 1 && litres > container.litres * container.cells).flatMap((host) =>
    Array.from({ length: host.count }, (_, i) => ({ host, place: { container: host.id, unit: i + 1 } }))
      .filter(({ place }) => !host.packedIn?.[place.unit]));
  const now = container.packedIn?.[unit];
  if (!hosts.length && !now) return null;
  return (
    <Field label={say('box.packedIn')}>
      <select value={now ? unitKey(now) : ''} onChange={(event) => {
        const chosen = hosts.find(({ place }) => unitKey(place) === event.target.value)?.place ?? null;
        change((project) => packed(project, own, chosen));
      }}>
        <option value="">{say('box.packedNowhere')}</option>
        {hosts.map(({ host, place }) => <option key={unitKey(place)} value={unitKey(place)}>{unitName(host, place.unit)}</option>)}
      </select>
    </Field>
  );
}

function UnitFields({ container, unit }: { container: Container; unit: number }) {
  const { say, change } = useDesk();
  const code = container.unitCodes?.[unit];
  const name = nameWithoutCode(container.unitNames?.[unit] ?? '', code);
  const aside = container.unitsAside ?? [];
  const use = (on: boolean) => {
    const unitsAside = on ? aside.filter((one) => one !== unit) : [...aside, unit];
    change((now) => changedContainer(now, container.id, { unitsAside }));
  };
  /** The name starts with the code: they are written together. */
  const write = (nextCode: string, nextName: string) => change((now) => {
    const coded = renamed(now, container.id, { names: 'unitCodes', unit, text: nextCode.trim() });
    return renamed(coded, container.id, { names: 'unitNames', unit, text: nameWithCode(nextName.trim(), nextCode.trim()) });
  });
  return (
    <fieldset>
      <legend>{say('box.unit')}</legend>
      <Badge mark={container.marks?.[unit]} code={unitLabel(container, unit).code} />
      <Field label={say('box.code')}><Text className="short" value={code ?? ''} onChange={(text) => write(text, name)} /></Field>
      <Field label={say('box.name')}><Text value={name} onChange={(text) => write(code ?? '', text)} /></Field>
      <MarkFields container={container} unit={unit} />
      <PackedField container={container} unit={unit} />
      <Check label={say('box.used')} checked={!aside.includes(unit)} onChange={use} />
    </fieldset>
  );
}

/** Changes a kind of box. `gesture`: what is slid or typed under one name is one step to undo. */
function useKind({ id }: Container) {
  const { change } = useDesk();
  return (next: Partial<Container>, gesture?: string) => change((now) => changedContainer(now, id, next), gesture && `${gesture} ${id}`);
}

function SizeFields({ container }: { container: Container }) {
  const { say } = useDesk();
  const set = useKind(container);
  const { inside, litres } = container;
  const resize = (side: typeof SIDES[number], value: number) => {
    const next = { ...inside ?? NO_SIZE, [side]: value };
    const volume = next.length * next.width * next.height / CUBIC_MM;
    set({ inside: next, ...(volume > 0 && { litres: volume }) }, 'size');
  };
  return (
    <>
      <span className="muted wide">{say('box.inside')}</span>
      {SIDES.map((side) => (
        <Field key={side} label={say(`box.${side}`)}>
          <Num value={inside?.[side] ?? null} least={0} most={5000} onChange={(value) => resize(side, value)}
            onEmpty={() => set({ inside: null })} />
        </Field>
      ))}
      <Field label={say('box.litres')}>
        <Num value={Math.round(litres * 1000) / 1000} least={0} most={10_000} onChange={(value) => set({ litres: value }, 'litres')} />
      </Field>
    </>
  );
}

const OUTSIDE = { length: 0, width: 0 };
/** The box from outside: only its labels need it. */
function OutsideFields({ container }: { container: Container }) {
  const { say } = useDesk();
  const set = useKind(container);
  const { top } = container;
  return (
    <>
      <span className="muted wide">{say('box.outside')}</span>
      {SIDES.map((side) => (
        <Field key={side} label={say(`box.${side}`)}>
          <Num value={top?.[side] ?? null} least={0} most={5000} onChange={(value) => set({ top: { ...top ?? OUTSIDE, [side]: value } }, 'outside')}
            onEmpty={() => set({ top: side === 'height' && top ? { ...top, height: undefined } : undefined })} />
        </Field>
      ))}
    </>
  );
}

const numbersIn = (text: string): number[] => (text.match(/\d+/g) ?? []).map(Number);

function CellsFields({ container }: { container: Container }) {
  const { say } = useDesk();
  const set = useKind(container);
  const { cells, removable, walls, layout } = container;
  return (
    <>
      <Field label={say('box.cells')}>
        <Num value={cells} least={1} most={500} whole onChange={(value) => set({ cells: value, layout: undefined })} />
      </Field>
      {cells > 1 && (
        <>
          <Field label={say('box.layout')}>
            <Text value={layout ?? ''} placeholder="6 / 6" onChange={(text) => set({ layout: spotsIn(text, cells) ? text : undefined })} />
          </Field>
          <Fine><Check label={say('box.removable')} checked={!!removable} onChange={(on) => set({ removable: on })} />
          {removable && (
            <Field label={say('box.walls')}><Text value={walls?.join(', ') ?? ''} onChange={(text) => set({ walls: numbersIn(text) })} /></Field>
          )}</Fine>
        </>
      )}
    </>
  );
}

export function BoxPanel() {
  const { say, box } = useDesk();
  return box ? <BoxFields {...box} /> : <Empty>{say('box.none')}</Empty>;
}

function BoxFields({ container, unit }: { container: Container; unit: number }) {
  const { say, removeBox } = useDesk();
  const set = useKind(container);
  return (
    <div className="box-fields">
      <UnitFields key={`${container.id} ${unit}`} container={container} unit={unit} />
      <fieldset>
        <legend>{say('box.kind')}</legend>
        <Field label={say('box.name')}>
          <Text value={container.name} onChange={(name) => { if (name.trim()) set({ name: name.trim() }); }} />
        </Field>
        <Field label={say('box.count')}>
          <Num value={container.count} least={1} most={1000} whole onChange={(count) => set({ count }, 'count')} />
        </Field>
        <CellsFields container={container} />
        <SizeFields container={container} />
        <Fine><OutsideFields container={container} /></Fine>
        <Check label={say('box.used')} checked={!container.aside} onChange={(on) => set({ aside: !on })} />
        <button type="button" className="btn danger" onClick={removeBox}><Icon name="remove" />{say('do.removeBox')}</button>
      </fieldset>
    </div>
  );
}
