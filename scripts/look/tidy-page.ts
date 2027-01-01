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
/** What waits for its box, and what was seen: the `id` of each. */
const aside = new Set<string>();
const seen = new Set<string>();
/** A second press that comes too early is not meant for the button that has just changed. */
const PAUSE = 600;
let ready = 0;
let at = 0;

// A viewer without storage starts again each time.
function recall(): void {
  try {
    const kept = JSON.parse(localStorage.getItem(key) ?? '{}') as { done?: string[]; aside?: string[]; at?: string };
    kept.aside?.forEach((id) => aside.add(id));
    stops.filter(({ code }) => kept.done?.includes(code)).forEach(({ code }) => done.add(code));
    at = Math.max(0, stops.findIndex(({ code }) => code === kept.at));
  } catch { /* Nothing was kept. */ }
}

function keep(): void {
  try {
    localStorage.setItem(key, JSON.stringify({ done: [...done], aside: [...aside], at: stops[at].code }));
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
  const discs = (isGone: boolean, times: number, fill: string) => stops.flatMap(({ code, rings }) => rings
    .filter(({ id }) => (done.has(code) && !aside.has(id)) === isGone)
    .map(({ x, y, reach }) => `<circle cx="${x}" cy="${y}" r="${reach * times}" fill="${fill}"/>`));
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

/** Those of this box that did not come on the screen yet. */
const unseen = (): Ring[] => stops[at].rings.filter(({ id }) => !seen.has(id) && !aside.has(id));

function tellNext(): void {
  const { length: count } = unseen();
  const text = count ? told('more', { count }) : words[stops[at].isApart ? 'apartNext' : 'next'];
  const asked = find('#next');
  if (asked.textContent !== text && !count) ready = Date.now() + PAUSE;
  asked.textContent = text;
  asked.classList.toggle('more', count > 0);
}

const watch = new IntersectionObserver((all) => {
  all.filter(({ isIntersecting }) => isIntersecting).forEach(({ target }) => seen.add((target as HTMLElement).dataset.id!));
  tellNext();
}, { threshold: 0.6 });

function nearOf(ring: Ring, i: number): HTMLButtonElement {
  const across = 2.3 * ring.reach;
  const canvas = Object.assign(document.createElement('canvas'), { width: NEAR * 2, height: NEAR * 2 });
  canvas.getContext('2d')!.drawImage(photo, ring.x - across / 2, ring.y - across / 2, across, across, 0, 0, canvas.width, canvas.height);
  const made = button(told('part', { number: i + 1 }), () => { look(ring); });
  made.className = ring.isSure ? '' : 'maybe';
  made.append(canvas);
  return made;
}

/** A part, its number, and a button to set it aside, or to say that it is in its box. What is set aside with all its stop has none. */
function partOf(ring: Ring, i: number, text?: string, press?: () => void): HTMLElement {
  const made = Object.assign(document.createElement('div'), { className: `part${aside.has(ring.id) ? ' aside' : ''}` });
  const near = nearOf(ring, i);
  near.dataset.id = ring.id;
  made.append(near, Object.assign(document.createElement('small'), { textContent: ring.parts.join(' + ') || '?' }));
  if (!text || !press) return made;
  const act = button(`${text}, ${near.getAttribute('aria-label')}`, press);
  act.textContent = text;
  made.append(act);
  return made;
}

function putAside(ring: Ring): void {
  if (!aside.delete(ring.id)) aside.add(ring.id);
  show(false);
}

/** What waits comes back under the buttons, and at the end. */
function listAsides(): void {
  const all = stops.flatMap(({ code, rings }) => rings.filter(({ id }) => aside.has(id)).map((ring) => ({ code, ring })));
  document.querySelectorAll('.asides').forEach((place) => {
    const row = Object.assign(document.createElement('div'), { className: 'row' });
    row.append(...all.map(({ code, ring }, i) => {
      const made = partOf(ring, i, told('settle', { code }), () => { settle(code, ring); });
      made.className = 'part';
      return made;
    }));
    place.replaceChildren(...all.length ? [Object.assign(document.createElement('h2'), { textContent: told('asides', { count: all.length }) }), row] : []);
  });
}

/** One that waited is in its box. When its box was not done, it is seen there again. */
function settle(code: string, { id }: Ring): void {
  aside.delete(id);
  const stop = stops.find((one) => one.code === code)!;
  if (!done.has(code) && stop.rings.length === 1) done.add(code);
  if (done.has(stops[at].code)) at = nextFrom() ?? at;
  show(false);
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

const nextFrom = (): number | undefined => stops.map((_, i) => (at + i) % stops.length).find((i) => !done.has(stops[i].code));

/** `isNew`: one comes to this box, and sees the whole table again. */
function show(isNew = true): void {
  const { code, name, kind, trip, rings, ground, ink, edge, isApart } = stops[at];
  const isOver = done.size === stops.length;
  find('#work').hidden = isOver;
  find('#over').hidden = !isOver;
  keep();
  listAsides();
  if (isOver) {
    find('#over strong').textContent = aside.size ? words.almost : words.done;
    const heap = stops.filter(({ isApart }) => isApart).flatMap(({ rings: all }) => all).length;
    find('#heap').textContent = heap ? told('heap', { count: heap }) : '';
    find('#over img').hidden = aside.size > 0;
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
  const still = stops.flatMap((stop) => stop.rings.filter(({ id }) => !done.has(stop.code) || aside.has(id))).length;
  find('#left').textContent = told('left', { count: still, boxes: stops.length - done.size });
  Object.assign(find<HTMLProgressElement>('progress'), { max: stops.length, value: done.size });
  watch.disconnect();
  const { scrollLeft } = find('#near');
  find('#near').replaceChildren(...rings.map((ring, i) => (isApart ? partOf(ring, i) : partOf(ring, i, words.aside, () => { putAside(ring); }))));
  find('#near').scrollLeft = isNew ? 0 : scrollLeft;
  find('#near').querySelectorAll('[data-id]').forEach((one) => { watch.observe(one); });
  if (isNew) ready = Date.now() + PAUSE;
  tellNext();
  find('#doubt').hidden = isApart || rings.every(({ isSure }) => isSure);
  find<HTMLButtonElement>('#back').disabled = !at;
  drawGone();
  if (isNew) look();
  listBoxes();
}

function goTo(i: number): void {
  at = i;
  done.delete(stops[at].code);
  show();
  scrollTo(0, 0);
}

/** Nothing is put away before each part was seen: the first press shows those that are left. */
function next(): void {
  const [first] = unseen();
  if (first) {
    document.querySelector(`#near [data-id="${first.id}"]`)!.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
    return;
  }
  if (Date.now() < ready) return;
  done.add(stops[at].code);
  at = nextFrom() ?? at;
  show();
}

function restart(): void {
  done.clear();
  aside.clear();
  seen.clear();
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
