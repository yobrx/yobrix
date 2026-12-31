// What the page of a table to tidy does. It is written whole in that page, which has nothing else: it takes nothing from the other files.
import type { Ring, Stop } from './stops.ts';

/** `shadow`: what goes with a part that is put away, in times its reach. */
export interface Table { key: string; width: number; height: number; shadow: number; stops: Stop[]; words: Record<string, string> }

const LEAST = 15;
const NEAR = 98;
const { key, width, height, shadow, stops, words } = JSON.parse(document.querySelector('#table')!.textContent) as Table;
const find = <T extends Element = HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;
const told = (word: string, places: Record<string, string | number>): string =>
  words[word].replace(/\{(\w+)\}/g, (_, name: string) => String(places[name]));
const [view, sheet, whole] = [find('#view'), find('#sheet'), find('#whole')];
const photo = find<HTMLImageElement>('#photo');
const done = new Set<string>();
let at = 0;

// A viewer without storage starts again each time.
function recall(): void {
  try {
    const kept = JSON.parse(localStorage.getItem(key) ?? '{}') as { done?: string[]; at?: string };
    stops.filter(({ code }) => kept.done?.includes(code)).forEach(({ code }) => done.add(code));
    at = Math.max(0, stops.findIndex(({ code }) => code === kept.at));
  } catch { /* Nothing was kept. */ }
}

function keep(): void {
  try {
    localStorage.setItem(key, JSON.stringify({ done: [...done], at: stops[at].code }));
  } catch { /* It is only a help. */ }
}

/** The circles stay large enough to be seen on a phone, however small the photo is. */
function drawRings(): void {
  const dot = width / (sheet.clientWidth || width);
  const all = stops[at].rings.map(({ x, y, reach, isSure }) => {
    return { isSure, circle: `<circle cx="${x}" cy="${y}" r="${Math.max(reach, LEAST * dot)}"` };
  });
  const box = `<rect width="${width}" height="${height}"`;
  const rings = all.map(({ circle, isSure }) => `${circle} fill="none" stroke="#fff" stroke-width="${6 * dot}"/>
    ${circle} class="${isSure ? '' : 'maybe'}" fill="none" stroke-width="${3.5 * dot}" ${isSure ? '' : `stroke-dasharray="${7 * dot} ${4 * dot}"`}/>`);
  find<SVGElement>('#rings').innerHTML = `<mask id="lit">${box} fill="#fff"/>${all.map(({ circle }) => `${circle}/>`).join('')}</mask>
    ${box} fill-opacity=".66" mask="url(#lit)"/>${rings.join('')}`;
}

/** What is put away shows the table that was under it; what is still there stays in front. */
function drawGone(): void {
  const discs = (isGone: boolean, times: number, fill: string) => stops.filter(({ code }) => done.has(code) === isGone)
    .flatMap(({ rings }) => rings.map(({ x, y, reach }) => `<circle cx="${x}" cy="${y}" r="${reach * times}" fill="${fill}"/>`));
  find<SVGElement>('#gone').innerHTML = [...discs(true, shadow, '#fff'), ...discs(false, 1, '#000')].join('');
}

/** Shows the photo larger around a point, or whole again. */
function look(point?: Pick<Ring, 'x' | 'y'>): void {
  view.style.height = point ? `${view.clientHeight}px` : '';
  view.classList.toggle('large', !!point);
  whole.hidden = !point;
  drawRings();
  const dot = sheet.clientWidth / width;
  view.scrollTo(point ? point.x * dot - view.clientWidth / 2 : 0, point ? point.y * dot - view.clientHeight / 2 : 0);
}

function button(name: string, press: () => void): HTMLButtonElement {
  const made = Object.assign(document.createElement('button'), { type: 'button', onclick: press });
  made.setAttribute('aria-label', name);
  return made;
}

function nearOf(ring: Ring, i: number): HTMLButtonElement {
  const across = 2.3 * ring.reach;
  const canvas = Object.assign(document.createElement('canvas'), { width: NEAR * 2, height: NEAR * 2 });
  canvas.getContext('2d')!.drawImage(photo, ring.x - across / 2, ring.y - across / 2, across, across, 0, 0, canvas.width, canvas.height);
  const made = button(told('part', { number: i + 1 }), () => { look(ring); });
  made.className = ring.isSure ? '' : 'maybe';
  made.append(canvas);
  return made;
}

function boxOf({ code, name, ground, ink, edge }: Stop, i: number): HTMLButtonElement {
  const isDone = done.has(code);
  const made = button([code, name, isDone && words.away].filter(Boolean).join(', '), () => { goTo(i); });
  made.textContent = code;
  made.className = isDone ? 'done' : '';
  if (i === at) made.setAttribute('aria-current', 'step');
  Object.assign(made.style, { background: ground, color: ink, borderColor: edge });
  return made;
}

function listBoxes(): void {
  const trips = [...new Set(stops.map(({ trip }) => trip))];
  find('#boxes').replaceChildren(...trips.flatMap((trip) => {
    const row = Object.assign(document.createElement('div'), { className: 'boxes' });
    row.append(...stops.flatMap((stop, i) => (stop.trip === trip ? [boxOf(stop, i)] : [])));
    return [Object.assign(document.createElement('h2'), { textContent: trip }), row];
  }));
}

function show(): void {
  const { code, name, kind, trip, rings, ground, ink, edge } = stops[at];
  const isOver = done.size === stops.length;
  find('#work').hidden = isOver;
  find('#over').hidden = !isOver;
  keep();
  if (isOver) {
    find<HTMLImageElement>('#over img').src = find('#sheet image').getAttribute('href')!;
    return;
  }
  Object.assign(find('#code').style, { background: ground, color: ink, borderColor: edge });
  find('#code').textContent = code;
  find('#name').textContent = name;
  find('#kind').textContent = kind;
  const left = stops.filter((stop, i) => stop.trip === trip && i !== at && !done.has(stop.code)).length;
  find('#count').textContent = told('count', { count: rings.length });
  find('#then').textContent = left ? told('then', { trip, count: left }) : '';
  Object.assign(find<HTMLProgressElement>('progress'), { max: stops.length, value: done.size });
  find('#near').replaceChildren(...rings.map(nearOf));
  find('#near').scrollLeft = 0;
  find('#doubt').hidden = rings.every(({ isSure }) => isSure);
  find<HTMLButtonElement>('#back').disabled = !at;
  drawGone();
  look();
  listBoxes();
}

function goTo(i: number): void {
  at = i;
  done.delete(stops[at].code);
  show();
  scrollTo(0, 0);
}

function next(): void {
  done.add(stops[at].code);
  const later = stops.map((_, i) => (at + i) % stops.length).find((i) => !done.has(stops[i].code));
  at = later ?? at;
  show();
}

function restart(): void {
  done.clear();
  goTo(0);
}

/** What was done is only lost when one says it twice. */
function askAgain({ currentTarget }: MouseEvent): void {
  const asked = currentTarget as HTMLButtonElement;
  const isSure = asked.textContent === words.sure;
  asked.textContent = isSure ? words.again : words.sure;
  if (isSure) restart();
}

find('#next').onclick = next;
find('#back').onclick = () => { goTo(at - 1); };
find('#again').onclick = askAgain;
find('#restart').onclick = restart;
whole.onclick = () => { look(); };
sheet.onclick = ({ clientX, clientY }) => {
  const { left, top, width: across, height: down } = sheet.getBoundingClientRect();
  look(view.classList.contains('large') ? undefined : { x: ((clientX - left) / across) * width, y: ((clientY - top) / down) * height });
};
document.onkeydown = ({ key: pressed, target }) => {
  if (find('#work').hidden || (target as Element).closest('#view')) return;
  if (pressed === 'ArrowRight') next();
  if (pressed === 'ArrowLeft' && at) goTo(at - 1);
};
new ResizeObserver(() => { if (!find('#work').hidden) drawRings(); }).observe(sheet);
recall();
await photo.decode();
show();
