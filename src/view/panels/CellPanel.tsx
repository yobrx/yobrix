// What goes in the cell one looks at, and how to put some of it elsewhere.
import { useMemo, useState } from 'react';
import { useDesk } from '../../controller/desk.ts';
import type { Say } from '../../i18n/words.ts';
import type { Container } from '../../model/containers/containers.ts';
import { type CellPlace, placeKey } from '../../model/plan/held.ts';
import { isUnsized } from '../../model/plan/kin.ts';
import { cellsInOrder } from '../../model/plan/places.ts';
import type { Cell, Item, Piece, Plan } from '../../model/plan/types.ts';
import { renamed } from '../../model/project/changes.ts';
import { cellAt, nameWithCode, piecesIn } from '../../model/project/moves.ts';
import { cellLabel, unitLabel } from '../../told/labels.ts';
import { nameOf } from '../../told/plan.ts';
import { Badge } from '../Badge.tsx';
import { Empty, Field, Heads, Icon, Text } from '../basics.tsx';

const countIn = (pieces: Piece[]): number => pieces.reduce((sum, { quantity }) => sum + quantity, 0);

/** The other cells, by their names: for a finger and for the keyboard, which do not drag. */
function CellChoice({ label, except, options, onPick }: {
  label: string; except: CellPlace; options: { key: string; name: string; cell: Cell }[]; onPick: (cell: Cell) => void;
}) {
  // One list in each row: they are only filled when one comes near.
  const [isNear, setNear] = useState(false);
  return (
    <select aria-label={label} value="" onPointerEnter={() => setNear(true)} onFocus={() => setNear(true)} onChange={(event) => {
      const chosen = options.find(({ key }) => key === event.target.value);
      if (chosen) onPick(chosen.cell);
    }}>
      <option value="">{label}</option>
      {isNear && options.filter(({ key }) => key !== placeKey(except))
        .map(({ key, name }) => <option key={key} value={key}>{name}</option>)}
    </select>
  );
}

const optionsOf = (plan: Plan, containers: Container[], say: Say) =>
  cellsInOrder(plan).map((cell) => ({ key: placeKey(cell), name: nameOf(cell, containers, say), cell }));

function ItemRows({ item, cell, options }: { item: Item; cell: Cell; options: ReturnType<typeof optionsOf> }) {
  const { say, hands } = useDesk();
  const coloursOf = useColours();
  const parts = (pieces: Piece[]) => ({ from: cell, parts: pieces.map(({ part }) => part) });
  const drags = (pieces: Piece[]) => ({
    draggable: true, onDragStart: () => hands.carry(parts(pieces)), onDragEnd: () => hands.carry(null),
  });
  return (
    <tbody>
      <tr className="group" {...drags(item.pieces)}>
        <th scope="rowgroup" colSpan={2}>{item.label}</th><td className="num">{countIn(item.pieces)}</td><td />
        <td><CellChoice label={say('cell.moveTo')} except={cell} options={options} onPick={(to) => hands.bring(parts(item.pieces), to)} /></td>
      </tr>
      {item.pieces.toSorted((a, b) => b.quantity - a.quantity).map((piece) => (
        <tr key={piece.part} {...drags([piece])}>
          <td className="num">{piece.part}</td><td>{piece.name}{isUnsized(piece) && <span className="muted"> ({say('cell.unsized')})</span>}</td><td className="num">{piece.quantity}</td>
          <td className="swatches">
            {coloursOf(piece.part).map(({ id, name, hex }) => <i key={id} title={name} style={{ background: `#${hex}` }} />)}
          </td>
          <td><CellChoice label={say('cell.moveTo')} except={cell} options={options} onPick={(to) => hands.bring(parts([piece]), to)} /></td>
        </tr>
      ))}
    </tbody>
  );
}

const SWATCHES = 12;
/** The colours one has of a part, the most numerous first. */
function useColours() {
  const { catalogue, collection } = useDesk();
  const byPart = useMemo(() => new Map(collection.parts.map(({ number, colours }) => [number, colours])), [collection]);
  return (part: string) => [...byPart.get(part) ?? []].sort(([, a], [, b]) => b - a).slice(0, SWATCHES)
    .flatMap(([id]) => catalogue.colours.get(id) ?? []);
}

function CellHead({ cell, container, options }: { cell: Cell; container: Container; options: ReturnType<typeof optionsOf> }) {
  const { say, hands, project, change } = useDesk();
  const isDone = !!project.held?.some((one) => one.isDone && placeKey(one) === placeKey(cell));
  const isOne = container.cells === 1;
  const [unit, own] = [unitLabel(container, cell.unit), cellLabel(container, cell)];
  const { code, name } = isOne ? { ...unit, name: container.unitNames?.[cell.unit] ? unit.name : '' } : own;
  const given = isOne ? container.unitCodes?.[cell.unit] : container.cellCodes?.[`${cell.unit}.${cell.cell}`];
  const rename = (text: string) => change((now) => renamed(now, container.id, {
    names: isOne ? 'unitNames' : 'cellNames', unit: cell.unit, cell: isOne ? undefined : cell.cell,
    text: text.trim() && nameWithCode(text.trim(), given),
  }));
  return (
    <div className="panel-head">
      <Badge mark={container.marks?.[cell.unit]} code={isOne || given ? code : `${unit.code} ${code}`} />
      <Field label={say('cell.name')}><Text value={name} onChange={rename} /></Field>
      <span className="muted">
        {say('cell.pieces', { count: countIn(piecesIn(cell)) })}, {say('cell.full', { share: Math.round(100 * cell.used / cell.capacity) })}
      </span>
      <button type="button" className={`btn${isDone ? '' : ' main'}`} aria-pressed={isDone} onClick={() => hands.putAway(cell, !isDone)}>
        <Icon name="check" />{say(isDone ? 'do.notAway' : 'do.away')}
      </button>
      <CellChoice label={say('cell.swapWith')} except={cell} options={options} onPick={(to) => hands.bring({ from: cell }, to)} />
    </div>
  );
}

export function CellPanel() {
  const { say, plan, project: { containers }, screen: { place } } = useDesk();
  const options = useMemo(() => optionsOf(plan, containers, say), [plan, containers, say]);
  const cell = place && cellAt(plan, place);
  const container = containers.find(({ id }) => id === place?.container);
  if (!cell || !container) return <Empty>{say('cell.none')}</Empty>;
  return (
    <>
      <CellHead {...{ cell, container, options }} />
      {cell.items.length ? (
        <table className="cell-parts">
          <thead className="sr"><Heads names={[say('parts.number'), say('parts.name'), say('parts.quantity')]} buttons={2} /></thead>
          {cell.items.toSorted((a, b) => b.litres - a.litres).map((item) => <ItemRows key={item.label} {...{ item, cell, options }} />)}
        </table>
      ) : <Empty>{say('cell.emptyCell')}</Empty>}
    </>
  );
}
