// A part to take: its picture in its colour, how many, where it is, and what can take its place when it is not found.
import type { CSSProperties } from 'react';
import { useDesk } from '../controller/desk.ts';
import type { Picking } from '../controller/picking.ts';
import type { Tinted } from '../controller/tinted.ts';
import type { Instead } from '../model/picking/instead.ts';
import { type InColour, type Need, needKey } from '../model/picking/needs.ts';
import { isClear, paintOf } from '../model/picking/shades.ts';
import type { Cell } from '../model/plan/types.ts';
import { type Line, codeAt } from '../told/loads.ts';
import { tintName } from '../told/tint-name.ts';
import { Badge } from './Badge.tsx';

export type Pictures = ReadonlyMap<string, Tinted>;
const paintId = (colour: number) => `paint-${colour}`;

/** The paints of the drawings, one for each colour. */
export function Paints({ colours }: { colours: number[] }) {
  const { catalogue } = useDesk();
  return (
    <svg className="sr" aria-hidden>
      {colours.map((id) => {
        const colour = catalogue.colours.get(id);
        const [red, green, blue] = colour ? paintOf(colour) : [];
        return red && (
          <filter key={id} id={paintId(id)} colorInterpolationFilters="sRGB">
            <feComponentTransfer>
              <feFuncR type="linear" slope={red.slope} intercept={red.add} />
              <feFuncG type="linear" slope={green.slope} intercept={green.add} />
              <feFuncB type="linear" slope={blue.slope} intercept={blue.add} />
            </feComponentTransfer>
          </filter>
        );
      })}
    </svg>
  );
}

function Picture({ of, pictures }: { of: InColour; pictures: Pictures }) {
  const { catalogue } = useDesk();
  const { address, paint } = pictures.get(needKey(of)) ?? {};
  const colour = catalogue.colours.get(of.colour);
  const filter = paint === undefined ? undefined : `url(#${paintId(paint)})${colour && isClear(colour) ? ' opacity(.65)' : ''}`;
  return <span className="find-picture">{address && <img src={address} alt="" loading="lazy" style={{ filter }} />}</span>;
}

function Tint({ colour }: { colour: number }) {
  const { say, catalogue } = useDesk();
  const style = { background: `#${catalogue.colours.get(colour)?.hex ?? 'ccc'}` } satisfies CSSProperties;
  return <span className="pick-tint"><i style={style} />{tintName(colour, catalogue, say)}</span>;
}

function CellBadge({ cell }: { cell: Cell | null }) {
  const { project: { containers } } = useDesk();
  const mark = cell && containers.find(({ id }) => id === cell.container)?.marks?.[cell.unit];
  return cell && <Badge mark={mark ?? undefined} code={codeAt(cell, containers)} />;
}

function Other({ need, by, picking: { insteadOf, replace, homeOf }, pictures }: {
  need: Need; by: Instead; picking: Picking; pictures: Pictures;
}) {
  const { say, catalogue } = useDesk();
  const count = by.each * need.quantity;
  return (
    <button type="button" className="pick-other" aria-pressed={insteadOf(need) === by} onClick={() => replace(need, by)}>
      <Picture of={by} pictures={pictures} />
      <span>
        <b>{say('pick.times', { count })}</b>
        <Tint colour={by.colour} />
        <small>{say(`pick.why.${by.why}`)} · {by.number} · {catalogue.part(by.number)?.name}</small>
        {by.left < count && <small className="fault">{say('pick.only', { count: by.left })}</small>}
      </span>
      <CellBadge cell={homeOf(by.number)} />
    </button>
  );
}

export function PickLine({ line: { need, cell, others, isSure }, isCase, picking, pictures }: {
  line: Line; isCase: boolean; picking: Picking; pictures: Pictures;
}) {
  const { say, catalogue } = useDesk();
  const { isTaken, isLost, insteadOf, insteads, lackOf, take, lose } = picking;
  const { number, colour, quantity } = need;
  const part = catalogue.part(number);
  const lack = lackOf(need);
  const isPlain = pictures.get(needKey(need))?.paint !== undefined && /\bPrint\b/.test(part?.name ?? '');
  const some = insteads.get(needKey(need)) ?? [];
  return (
    <li className={isTaken(need) ? 'done' : insteadOf(need) ? 'other' : isLost(need) ? 'lost' : undefined}>
      <button type="button" className="pick-take" aria-pressed={isTaken(need)} onClick={() => take(need)}>
        <Picture of={need} pictures={pictures} />
        <span>
          <span className="pick-many"><b>{say('pick.times', { count: quantity })}</b>{isCase && <CellBadge cell={cell} />}</span>
          <Tint colour={colour} />
          <small>{number} · {part?.name}</small>
          {isPlain && <small>{say('pick.plain')}</small>}
          {!isSure && cell && <small>{say('pick.likely')}</small>}
          {others.length > 0 && <small>{say('pick.also', { places: others.join(', ') })}</small>}
          {lack > 0 && <small className="fault">{say('pick.lack', { count: lack })}</small>}
        </span>
      </button>
      <button type="button" className="pick-lose" aria-pressed={isLost(need)} onClick={() => lose(need)}>{say('pick.lost')}</button>
      {isLost(need) && (
        <div className="pick-others">
          <p>{say(some.length ? 'pick.instead' : 'pick.nothing')}</p>
          {some.map((by) => <Other key={needKey(by)} need={need} by={by} picking={picking} pictures={pictures} />)}
        </div>
      )}
    </li>
  );
}
