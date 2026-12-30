// The boxes as one has them before one's eyes: each unit, its cells where they are, and what goes in them.
import type { CSSProperties, DragEvent } from 'react';
import { type Desk, useDesk } from '../controller/desk.ts';
import type { Container } from '../model/containers/containers.ts';
import { type Spot, spotsIn } from '../model/containers/layout.ts';
import { placeKey, placeOf } from '../model/plan/held.ts';
import { cellsInOrder } from '../model/plan/places.ts';
import { familiesIn } from '../model/families/report.ts';
import type { Cell } from '../model/plan/types.ts';
import { cellLabel, unitLabel } from '../told/labels.ts';
import { Badge, markStyle } from './Badge.tsx';
import { Empty, Icon } from './basics.tsx';

/** Without a layout, the cells go by rows of so many. */
const COLUMNS = 6;

const labelsIn = ({ items }: Cell): string => items.toSorted((a, b) => b.litres - a.litres).map(({ label }) => label).join(', ');

function classOf(cell: Cell, { screen: { place }, hands: { over }, found }: Desk, isDone: boolean): string {
  const key = placeKey(cell);
  return ['cell', !cell.items.length && 'bare', isDone && 'done', place && placeKey(place) === key && 'here', over === key && 'over',
    found && (found.cells.has(key) ? 'found' : 'aside')].filter(Boolean).join(' ');
}

function CellTile({ cell, container, spot, isDone }: { cell: Cell; container: Container; spot?: Spot; isDone: boolean }) {
  const desk = useDesk();
  const { say, screen: { look, place }, hands, isSimple, project: { families } } = desk;
  const told = () => (isSimple ? familiesIn(cell, families ?? {}).map((family) => say(`family.${family}`)).join(', ') : labelsIn(cell));
  const { code, name } = cellLabel(container, cell);
  const share = Math.round(100 * cell.used / cell.capacity);
  const where: CSSProperties = { gridColumn: spot ? `${spot.column} / span ${cell.span}` : `span ${cell.span}`, gridRow: spot?.row };
  const pass = (event: DragEvent) => { if (hands.pass(cell)) event.preventDefault(); };
  return (
    <button type="button" className={classOf(cell, desk, isDone)} style={where} draggable={cell.items.length > 0}
      aria-pressed={place !== null && placeKey(place) === placeKey(cell)}
      onClick={() => look(placeOf(cell))}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move';
        // Some browsers carry nothing that says nothing.
        event.dataTransfer.setData('text/plain', name || code);
        hands.carry({ from: cell });
      }}
      onDragEnd={() => hands.carry(null)} onDragEnter={pass} onDragOver={pass} onDragLeave={hands.leave}
      onDrop={(event) => {
        event.preventDefault();
        hands.drop(cell);
      }}>
      {code && <b className="code">{code}</b>}
      <span className="what">{name || told()}</span>
      {isDone && <span className="tick" title={say('cell.away')}><Icon name="check" /></span>}
      {cell.items.length > 0 && (
        <span className="fill" title={say('cell.full', { share })}>
          <i style={{ width: `${Math.min(100, share)}%` }} className={share > 100 ? 'much' : undefined} />
        </span>
      )}
    </button>
  );
}

interface UnitShown {
  container: Container;
  unit: number;
  cells: Cell[];
  /** The cells that are put away, by `placeKey`. */
  done: Set<string>;
}
function Unit({ container, unit, cells, done }: UnitShown) {
  const { screen: { look, open, place } } = useDesk();
  const { code, name } = unitLabel(container, unit);
  const mark = container.marks?.[unit];
  const isOne = container.cells === 1;
  const spots = container.layout ? spotsIn(container.layout, container.cells) : null;
  const columns = spots ? Math.max(...spots.map(({ column }) => column)) : Math.min(COLUMNS, container.cells);
  const isHere = place?.container === container.id && place.unit === unit;
  return (
    <article className={`unit${isOne ? ' one' : ''}${isHere ? ' here' : ''}`} style={{ ...markStyle(mark), '--columns': columns } as CSSProperties}>
      <button type="button" className="unit-name" onClick={() => {
        look({ container: container.id, unit, cell: isHere && place ? place.cell : cells[0]?.cell ?? 1 });
        open('box');
      }}>
        <Badge mark={mark} code={code} /><span>{name}</span>
      </button>
      <div className="cells">
        {cells.map((cell) => (
          <CellTile key={cell.cell} {...{ cell, container }} spot={spots?.[cell.cell - 1]} isDone={done.has(placeKey(cell))} />
        ))}
      </div>
    </article>
  );
}

function Kind({ container, done }: { container: Container; done: Set<string> }) {
  const { plan, screen: { showsEmpty, place } } = useDesk();
  // The plan fills them in an order of its own; one reads them by their numbers.
  const units = Map.groupBy(cellsInOrder(plan).filter((cell) => cell.container === container.id), ({ unit }) => unit);
  const isSeen = (cells: Cell[]) => showsEmpty || cells.some((cell) => cell.items.length || (place && placeKey(place) === placeKey(cell)));
  const seen = [...units].filter(([, cells]) => isSeen(cells));
  // What is put aside is still there to be taken up again.
  const isAside = !units.size;
  if (!seen.length && !(isAside && showsEmpty)) return null;
  return (
    <section className="kind" aria-label={container.name}>
      <h2>{container.name} <span className="muted">× {container.count}</span></h2>
      <div className={`units${container.cells > 1 ? ' large' : ''}`}>
        {seen.map(([unit, cells]) => <Unit key={unit} {...{ container, unit, cells, done }} />)}
        {isAside && Array.from({ length: container.count }, (_, i) => <Unit key={i} {...{ container, done }} unit={i + 1} cells={[]} />)}
      </div>
    </section>
  );
}

export function Boxes() {
  const { say, project: { containers, held, withUsual }, addBox, isForKids } = useDesk();
  const done = new Set(held?.filter(({ isDone }) => isDone).map(placeKey));
  if (!containers.length) {
    return (
      <Empty>
        {say(isForKids ? 'kids.noBoxes' : withUsual ? 'page.noBoxesYet' : 'page.noBoxes')}<br />
        <button type="button" className="btn main" onClick={addBox}><Icon name="plus" />{say('do.addBox')}</button>
      </Empty>
    );
  }
  return containers.map((container) => <Kind key={container.id} {...{ container, done }} />);
}
