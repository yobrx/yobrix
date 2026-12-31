// The photo of a table: whole or larger, with a circle around the parts of a box, or around all of them while one corrects it.
import { type MouseEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useDesk } from '../controller/desk.ts';
import { SHADOW } from '../model/table/cloth.ts';
import type { Spot } from '../model/table/table.ts';
import { IconButton } from './basics.tsx';

/** What the photo is larger around. */
export type Look = Pick<Spot, 'x' | 'y'>;
/** The least of a circle, and what a finger covers, on the screen. */
const LEAST = 15;
const NEAR = 98;

/** How many dots of the photo are in one of the screen. */
function useScale(width: number) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    if (!box.current) return undefined;
    const seen = new ResizeObserver(([{ contentRect }]) => setScale(width / (contentRect.width || width)));
    seen.observe(box.current);
    return () => seen.disconnect();
  }, [width]);
  return { box, scale };
}

/** What is put away shows the table that was under it; what is still there stays in front. */
function Gone() {
  const { table: { table, bare, isGone } } = useDesk();
  if (!table || !bare) return null;
  const { width, height, spots } = table;
  const [gone, left] = [spots.filter(isGone), spots.filter((spot) => !isGone(spot))];
  if (!gone.length) return null;
  return (
    <>
      <mask id="tidy-gone">
        {gone.map(({ id, x, y, reach }) => <circle key={id} cx={x} cy={y} r={reach * SHADOW} fill="#fff" />)}
        {left.map(({ id, x, y, reach }) => <circle key={id} cx={x} cy={y} r={reach} />)}
      </mask>
      <image href={bare} width={width} height={height} preserveAspectRatio="none" mask="url(#tidy-gone)" />
    </>
  );
}

function Rings({ spots, scale, isLit }: { spots: Spot[]; scale: number; isLit: boolean }) {
  const { table: { table, chosen } } = useDesk();
  if (!table) return null;
  const { width, height } = table;
  const all = spots.map((spot) => ({ spot, circle: { cx: spot.x, cy: spot.y, r: Math.max(spot.reach, LEAST * scale) } }));
  return (
    <svg viewBox={`0 0 ${width} ${height}`} aria-hidden>
      {isLit && (
        <>
          <Gone />
          <mask id="tidy-lit"><rect width={width} height={height} fill="#fff" />{all.map(({ spot, circle }) => <circle key={spot.id} {...circle} />)}</mask>
          <rect width={width} height={height} fillOpacity=".66" mask="url(#tidy-lit)" />
        </>
      )}
      {all.map(({ spot, circle }) => (
        <g key={spot.id} fill="none" className={[!spot.isSure && 'maybe', spot === chosen && 'chosen'].filter(Boolean).join(' ')}>
          <circle {...circle} stroke="#fff" strokeWidth={6 * scale} />
          <circle {...circle} className="ring" strokeWidth={3.5 * scale} strokeDasharray={spot.isSure ? undefined : `${7 * scale} ${4 * scale}`} />
        </g>
      ))}
    </svg>
  );
}

export function TidyPhoto({ look, onLook }: { look: Look | null; onLook: (look: Look | null) => void }) {
  const { say, table: { table, address, isEditing, entries, press } } = useDesk();
  const view = useRef<HTMLDivElement>(null);
  const { box, scale } = useScale(table?.width ?? 1);
  // Another box shows the whole table again.
  useEffect(() => onLook(null), []);
  useLayoutEffect(() => {
    const [{ current: seen }, { current: sheet }] = [view, box];
    if (!seen || !sheet || !table || !look) return;
    const dot = sheet.clientWidth / table.width;
    seen.scrollTo(look.x * dot - seen.clientWidth / 2, look.y * dot - seen.clientHeight / 2);
  }, [look]);
  if (!table) return null;
  const pointOf = ({ clientX, clientY }: Pick<MouseEvent, 'clientX' | 'clientY'>): Look => {
    const { left, top } = box.current!.getBoundingClientRect();
    return { x: (clientX - left) * scale, y: (clientY - top) * scale };
  };
  const middle = (): Look => {
    const { left, top, width, height } = view.current!.getBoundingClientRect();
    return pointOf({ clientX: left + width / 2, clientY: top + height / 2 });
  };
  const onPress = (event: MouseEvent) => {
    const point = pointOf(event);
    if (isEditing) press(point.x, point.y, LEAST * scale);
    else onLook(look ? null : point);
  };
  return (
    <div className={`tidy-frame${isEditing ? ' editing' : ''}`}>
      <div ref={view} className={`tidy-view${look ? ' large' : ''}`}>
        <div ref={box} className={isEditing ? 'editing' : undefined} style={{ '--shape': table.width / table.height } as React.CSSProperties} onClick={onPress}>
          {address && <img src={address} width={table.width} height={table.height} alt={say('tidy.photo')} />}
          <Rings spots={isEditing ? table.spots : entries.map(({ seen }) => seen)} scale={scale} isLit={!isEditing} />
        </div>
      </div>
      {/* A press on the photo sees it larger, but for the one who corrects it: the button then stays beside it, and hides no part. */}
      {(look || isEditing) && <IconButton name={look ? 'whole' : 'search'} label={say(look ? 'tidy.whole' : 'table.larger')} onPress={() => onLook(look ? null : middle())} />}
    </div>
  );
}

/** One part, seen from near. */
export function Near({ spot, label, onPress }: { spot: Spot; label: string; onPress?: () => void }) {
  const { table: { address, unseen: { see, shown } } } = useDesk();
  const canvas = useRef<HTMLCanvasElement>(null);
  const { id, x, y, reach } = spot;
  useEffect(() => {
    if (!canvas.current) return undefined;
    const watch = new IntersectionObserver(([{ isIntersecting }]) => { if (isIntersecting) see(id); }, { threshold: 0.6 });
    watch.observe(canvas.current);
    return () => watch.disconnect();
  }, [id]);
  useEffect(() => { if (shown?.id === id) canvas.current?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' }); }, [shown]);
  useEffect(() => {
    if (!address) return undefined;
    const photo = new Image();
    photo.onload = () => {
      const across = 2.3 * reach;
      canvas.current?.getContext('2d')?.drawImage(photo, x - across / 2, y - across / 2, across, across, 0, 0, NEAR * 2, NEAR * 2);
    };
    photo.src = address;
    return () => { photo.onload = null; };
  }, [address, x, y, reach]);
  return (
    <button type="button" className={`near${spot.isSure ? '' : ' maybe'}`} aria-label={label} disabled={!onPress} onClick={onPress}>
      <canvas ref={canvas} width={NEAR * 2} height={NEAR * 2} />
    </button>
  );
}
