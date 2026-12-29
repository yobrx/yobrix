// The sheets of labels, at their real size.
import type { CSSProperties } from 'react';
import { useDesk } from '../../controller/desk.ts';
import type { PrintedSheet } from '../../controller/printing.ts';
import { BADGE_GAP, BADGE_LINE, LINE, numberFont, pictureSide, tileHeight } from '../../model/print/fit.ts';
import { NOTE, placeOf } from '../../model/print/labels.ts';
import type { Area } from '../../model/print/faces.ts';
import type { Tile } from '../../model/print/tiles.ts';
import { type Drawn, type DrawnBoxes, type DrawnLabel } from '../../told/drawn.ts';
import { codeOf } from '../../told/labels.ts';
import { Badge } from '../Badge.tsx';

const mm = (value: number): string => `${Math.round(value * 100) / 100}mm`;
const boxOf = ({ width, height }: Area): CSSProperties => ({ width: mm(width), height: mm(height) });

/** The picture of a part, or its name when there is none. */
export function Picture({ of, name, side }: { of: string[]; name: string; side: number }) {
  const { printing: { ready } } = useDesk();
  const address = of.map((part) => ready?.pictures.get(part)).find(Boolean);
  const style = { width: mm(side), height: mm(side) };
  return address ? <img src={address} alt="" style={style} />
    : <span className="no-picture" style={{ ...style, fontSize: mm(Math.max(1.2, side * 0.13)) }}>{name}</span>;
}

function Tiles({ tiles, grid }: { tiles: Tile[]; grid: NonNullable<Drawn['fit']['grid']> }) {
  const { say, printing: { settings } } = useDesk();
  const { tile, withNumbers } = grid;
  const columns = Math.min(grid.columns, tiles.length);
  return (
    <div className="tiles" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridAutoRows: mm(tileHeight(tile, withNumbers)) }}>
      {tiles.map(({ number, name, quantity, pictures }) => (
        <figure key={number}>
          <Picture of={pictures} name={name} side={pictureSide(tile)} />
          {withNumbers && <figcaption style={{ fontSize: mm(numberFont(tile)) }}>{number}</figcaption>}
          {settings.withQuantities && <b style={{ fontSize: mm(numberFont(tile)) }}>{say('print.times', { count: quantity })}</b>}
        </figure>
      ))}
    </div>
  );
}

function Content({ of: { code, mark, tiles, fit: { pad, title, grid } } }: { of: Drawn }) {
  return (
    <div className="label-in" style={{ padding: mm(pad), gap: mm(pad / 2) }}>
      {title && (
        <div className="label-title" style={{ fontSize: mm(title.font), lineHeight: LINE, height: mm(title.height) }}>
          {(code || mark) && <Badge mark={mark} code={code} />}
          <div>{title.lines.map((line, i) => <p key={i}>{line}</p>)}</div>
        </div>
      )}
      {grid && <Tiles tiles={tiles} grid={grid} />}
    </div>
  );
}

const BoxesInside = ({ of: { words, badges, font, height } }: { of: DrawnBoxes }) => (
  <div className="label-boxes" style={{ height: mm(height), fontSize: mm(font), lineHeight: BADGE_LINE, columnGap: `${BADGE_GAP}em` }}>
    <span>{words}</span>
    {badges.map(({ code, mark }, i) => <span key={i}><Badge mark={mark} code={code} /></span>)}
  </div>
);

const Drawing = ({ of, area }: { of: DrawnLabel; area: Area }) => (
  <div className="label" style={boxOf(area)}>
    <div className="label-main" style={{ height: mm(area.height - (of.boxes?.height ?? 0)) }}><Content of={of} /></div>
    {of.boxes && <BoxesInside of={of.boxes} />}
    {of.spots.map((spot) => (
      <div key={spot.key} className="label-spot" style={{ ...boxOf(spot), left: mm(spot.left), top: mm(spot.top) }}><Content of={spot} /></div>
    ))}
  </div>
);

function LaidLabel({ of: { label, x, y, drawn } }: { of: PrintedSheet['laid'][number] }) {
  const { say } = useDesk();
  const { area, isNoted, isTurned, face, half, container, unit, filled } = label;
  const place = placeOf(label);
  const where = `${codeOf(container, unit, filled?.cell ?? null) || container.name} · ${say(`face.${face}`)}${half ? ` ${half}/2` : ''}`;
  return (
    <div className="laid" style={{ left: mm(x), top: mm(y), ...boxOf(place) }}>
      <div className={isTurned ? 'turned' : undefined} style={isTurned ? { left: mm(place.width) } : undefined}>
        <Drawing of={drawn} area={area} />
        {isNoted && <p className="label-note" style={{ height: mm(NOTE), width: mm(area.width) }}>✂ {where}</p>}
      </div>
    </div>
  );
}

const nameOfPage = ({ width, height }: Area): string => `size-${Math.round(width * 10)}-${Math.round(height * 10)}`;

/** Each sheet says its own size to the printer. */
export function Sheets() {
  const { printing: { sheets } } = useDesk();
  const sizes = new Map(sheets.map(({ size }) => [nameOfPage(size), size]));
  const rules = [...sizes].map(([name, { width, height }]) => `@page ${name} { size: ${mm(width)} ${mm(height)}; margin: 0; }`).join('\n');
  return (
    <>
      <style>{rules}</style>
      {sheets.map(({ laid, size, margin }, i) => (
        // A little less than the page: a sheet that filled it would push an empty one after it.
        <section key={i} className="sheet" style={{ ...boxOf({ width: size.width, height: size.height - 0.2 }), page: nameOfPage(size) }}>
          <div style={{ left: mm(margin), top: mm(margin) }}>
            {laid.map((one, n) => <LaidLabel key={n} of={one} />)}
          </div>
        </section>
      ))}
    </>
  );
}
