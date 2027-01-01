// A page to put away the parts of a photo, box after box: those of one box are circled, and a button goes to the next one.
// It needs Chrome and the catalogue. The page is one file, that asks for nothing. With a name that ends with .json, it is a table for the
// page of YoBriX instead, with its photo: "Put a table away" opens it, and a part can be corrected there.
//
//   node scripts/tidy-photo.ts <project> <photo.jpg> <page.html | table.json> <groups.json> [--lang fr] [--catalogue folder]
//
// The groups are those of `label-photo.ts`. A point may say how far the parts reach around it, in the same measure: [200, 560, 45].
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { parseArgs } from 'node:util';
import { type Key, type Say, languageOf, sayIn } from '../src/i18n/words.ts';
import { en } from '../src/lang/en.ts';
import type * as Cloth from '../src/model/table/cloth.ts';
import { SHADOW } from '../src/model/table/cloth.ts';
import { type Spot, readTable } from '../src/model/table/table.ts';
import { inChrome } from './look/chrome.ts';
import { type Asked, askedIn, photoIn } from './look/groups.ts';
import { openShelf, safe } from './look/shelf.ts';
import { drawnStops } from './look/stops.ts';
import type { Table } from './look/tidy-page.ts';

const WIDEST = 3400;
/** The table without its parts is seen from less near. */
const BARE = 1700;

interface Developed { photo: string; width: number; height: number; scale: number }

/** The part of the photo that is asked for, as light as it is asked. Drawn again, it no longer says where nor when it was taken. */
const developed = (from: string, { width: wide, crop, light = 1 }: Asked) => inChrome((page) => page.run(async (
  src, asked, widest,
): Promise<Developed> => {
  const image = Object.assign(new Image(), { src });
  await image.decode();
  const dots = image.naturalWidth / (asked.width ?? image.naturalWidth);
  const [x, y, across, down] = asked.crop ?? [0, 0, image.naturalWidth / dots, image.naturalHeight / dots];
  const scale = Math.min(dots, widest / across);
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(across * scale), height: Math.round(down * scale) });
  const paper = canvas.getContext('2d')!;
  paper.drawImage(image, x * dots, y * dots, across * dots, down * dots, 0, 0, canvas.width, canvas.height);
  const seen = paper.getImageData(0, 0, canvas.width, canvas.height);
  const lit = Uint8ClampedArray.from({ length: 256 }, (_, value) => 255 * (value / 255) ** (1 / asked.light));
  seen.data.forEach((value, i) => { if (i % 4 < 3) seen.data[i] = lit[value]; });
  paper.putImageData(seen, 0, 0);
  return { photo: canvas.toDataURL('image/jpeg', 0.84), width: canvas.width, height: canvas.height, scale };
}, from, { width: wide, crop, light }, WIDEST));

/** The groups, in the dots of the photo that is shown. */
const movedTo = ({ groups, crop: [left, top] = [0, 0, 0, 0] }: Asked, scale: number) => groups.map(({ label: _, at, ...group }) => ({
  ...group, at: at.map(([x, y, reach]) => [(x - left) * scale, (y - top) * scale, ...(reach ? [reach * scale] : [])].map(Math.round)),
}));

const wordsIn = (say: Say): Record<string, string> =>
  Object.fromEntries((Object.keys(en) as Key[]).filter((key) => key.startsWith('tidy.')).map((key) => [key.slice('tidy.'.length), say(key)]));

/** The photo without its parts. The page draws it as YoBriX does, with the same code. */
const barePhoto = (photo: string, spots: Spot[]) => {
  const code = stripTypeScriptTypes(readFileSync(new URL('../src/model/table/cloth.ts', import.meta.url), 'utf8'));
  const circles = spots.map(({ x, y, reach }) => ({ x, y, reach }));
  return inChrome((page) => page.run(async (src, written, around, wide): Promise<string> => {
    const { clearTable } = await import(URL.createObjectURL(new Blob([written], { type: 'text/javascript' }))) as typeof Cloth;
    const image = Object.assign(new Image(), { src });
    await image.decode();
    const scale = Math.min(1, wide / image.naturalWidth);
    const canvas = Object.assign(document.createElement('canvas'), {
      width: Math.round(image.naturalWidth * scale), height: Math.round(image.naturalHeight * scale),
    });
    const paper = canvas.getContext('2d')!;
    paper.drawImage(image, 0, 0, canvas.width, canvas.height);
    const dots = paper.getImageData(0, 0, canvas.width, canvas.height);
    [...clearTable(dots, around.map(({ x, y, reach }) => ({ x: x * scale, y: y * scale, reach: reach * scale })))];
    paper.putImageData(dots, 0, 0);
    return canvas.toDataURL('image/jpeg', 0.8);
  }, photo, code, circles, BARE));
};

function pageOf(photo: string, bare: string, table: Table, language: string): string {
  const { words, width, height } = table;
  const beside = (name: string) => readFileSync(new URL(`look/tidy-page.${name}`, import.meta.url), 'utf8');
  const told = (word: string) => safe(words[word]);
  return `<!doctype html><html lang="${language}"><meta charset="utf-8"><title>${told('title')}</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>${beside('css')}</style>
<main id="work"><progress aria-label="${told('title')}"></progress>
<header class="pad"><div id="code"></div><div aria-live="polite"><h1 id="name"></h1><p id="kind"></p><p id="count"></p><p id="then"></p><p id="left"></p></div></header>
<div class="frame"><div id="view" tabindex="0" aria-label="${told('photo')}"><div id="sheet" style="--shape:${width / height}">
<img id="photo" src="${photo}" width="${width}" height="${height}" alt="${told('photo')}">
<svg viewBox="0 0 ${width} ${height}" aria-hidden="true"><mask id="gone"></mask>
<image href="${bare}" width="${width}" height="${height}" preserveAspectRatio="none" mask="url(#gone)"/><g id="rings"></g></svg></div></div>
<button id="whole" type="button" hidden>${told('whole')}</button></div>
<div class="side"><div class="pad"><div id="near"></div><p id="tip">${told('tip')}</p><p id="doubt" hidden>${told('doubt')}</p></div>
<nav class="pad"><button id="back" type="button">${told('back')}</button><button id="next" type="button">${told('next')}</button></nav>
<section class="asides pad"></section>
<details class="pad"><summary>${told('all')}</summary><div id="boxes"></div><button id="again" type="button">${told('again')}</button></details></div></main>
<section id="over" class="pad" hidden><strong>${told('done')}</strong><p id="heap"></p><img alt=""><button id="restart" type="button">${told('again')}</button><div class="asides"></div></section>
<script type="application/json" id="table">${JSON.stringify(table).replaceAll('<', String.raw`\u003c`)}</script>
<script type="module">${stripTypeScriptTypes(beside('ts'))}</script></html>`;
}

const { values, positionals: [file, photoFile, out, groupsFile] } = parseArgs({
  allowPositionals: true, options: { lang: { type: 'string' }, catalogue: { type: 'string', default: 'data/catalogue' } },
});
if (!groupsFile) throw new Error('node scripts/tidy-photo.ts <project> <photo.jpg> <page.html | table.json> <groups.json> [--lang fr]');
const language = languageOf(values.lang, process.env.YOBRIX_LANG, process.env.LANG);
const say = sayIn(language);
const asked = askedIn(groupsFile);
const shelf = await openShelf(file, values.catalogue, say);
const { photo, width, height, scale } = await developed(photoIn(photoFile), asked);
const groups = movedTo(asked, scale);
const table = readTable({ groups }, { width, height });
const stops = drawnStops(table, shelf, say);
if (!stops.length) throw new Error(`No group in ${groupsFile}`);
const key = `yobrix-tidy-${createHash('sha256').update(JSON.stringify(stops)).digest('hex').slice(0, 12)}`;
writeFileSync(out, out.endsWith('.json') ? JSON.stringify({ width, groups, photo })
  : pageOf(photo, await barePhoto(photo, table.spots), { key, width, height, shadow: SHADOW, stops, words: wordsIn(say) }, language));
// What the page says, to check it: how many circles for each box.
stops.forEach(({ code, trip, rings }) => { console.log(`${code}\t${trip}\t${rings.length}`); });
