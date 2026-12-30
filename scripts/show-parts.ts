// A picture that says where some parts go: each one with its number and its size, then the label of its box.
// It needs Chrome and the catalogue.
//
//   node scripts/show-parts.ts <project> <picture.png> <part[:note]…> [--lang fr] [--catalogue folder] [--photos folder]
//
// A note is what helps to tell the part, as its colour. The real pictures are shown when they are already there:
// nothing is downloaded.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { projectIn } from '../src/computer/project-file.ts';
import { type Say, languageOf, sayIn } from '../src/i18n/words.ts';
import { openCatalogue } from '../src/model/catalogue/catalogue.ts';
import type { PartInfo } from '../src/model/catalogue/types.ts';
import { partsOfSets } from '../src/model/parts/parts.ts';
import { itemsOf } from '../src/model/plan/items.ts';
import { placesOf } from '../src/model/plan/places.ts';
import { makePlan } from '../src/model/plan/plan.ts';
import { collectionOf } from '../src/model/project/collection.ts';
import type { Project } from '../src/model/project/project.ts';
import { placeLabel, sortTold } from '../src/told/labels.ts';
import { SYMBOL_DRAWINGS } from '../src/view/look/drawings.ts';
import { coloursOf } from '../src/view/look/mark-colours.ts';
import { inChrome, wait } from './look/chrome.ts';

const WIDTH = 520;
const STYLE = `*{box-sizing:border-box;margin:0}
body{font:700 21px/1.2 system-ui,Arial,sans-serif;background:#fff;color:#13242c;padding:8px 14px}
ul{list-style:none;padding:0}
li{display:flex;align-items:center;gap:14px;padding:8px 0;border-bottom:1px solid #d3dcdf}
li:last-child{border:0}
figure{width:150px;text-align:center;flex:none}
img{display:block;width:150px;height:112px;object-fit:contain}
figcaption{font-size:11px;font-weight:400;color:#5c6e75}
figcaption b{display:block;font-size:15px;color:#13242c;margin-top:2px}
i{font-style:normal;color:#93a5ac;font-size:28px}
.all{display:grid;gap:10px}
.to{display:flex;align-items:center;gap:13px}
.kind{flex:none;display:flex;flex-direction:column;align-items:center;white-space:nowrap}
.badge{align-self:stretch;display:inline-flex;align-items:center;justify-content:center;gap:7px;
min-width:104px;min-height:62px;padding:4px 12px;border:3px solid;border-radius:11px;font-size:38px;line-height:1}
svg{width:36px;height:36px}
small{display:block;font-size:15px;font-weight:400;color:#44585f;margin-top:3px}`;

const NUMBER = String.raw`\d+(?: \d/\d|/\d)?`;
const STUDS = new RegExp(String.raw`(?<![\d/.])${NUMBER}(?: x ${NUMBER}){1,2}(?![\d.])`);
const safe = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

/** In studs when the name says it, else as it is measured. The name of a wheel is in millimetres: it does not count. */
function sizeTold({ name, size }: PartInfo, say: Say): string {
  const studs = /wheel|tyre|tire/i.test(name) ? undefined : STUDS.exec(name)?.[0];
  if (studs) return say('size.studs', { size: studs.replaceAll(' x ', '×') });
  return size ? say('size.measured', { length: size.length / 10, width: size.width / 10 }) : '';
}

type Place = NonNullable<ReturnType<ReturnType<typeof placesOf>['get']>>[number];

function placeDrawn(cell: Place, { containers }: Project, say: Say): string {
  const container = containers.find(({ id }) => id === cell.container)!;
  const { code, name, inside } = placeLabel(container, cell, containers);
  const mark = container.marks?.[cell.unit];
  const { ground, ink, edge } = coloursOf(mark) ?? { ground: '#fff', ink: '#111', edge: '#555' };
  const symbol = mark?.symbol
    ? `<svg viewBox="0 0 48 48" fill="currentColor" fill-rule="evenodd"><path d="${SYMBOL_DRAWINGS[mark.symbol]}"/></svg>` : '';
  const badge = `<b class="badge" style="background:${ground};color:${ink};border-color:${edge}">${symbol}${safe(code)}</b>`;
  const within = inside ? `<small>${safe(say('find.inside', { box: inside }))}</small>` : '';
  return `<div class="to"><div class="kind">${badge}<small>${safe(sortTold(container, say))}</small></div><p>${safe(name)}${within}</p></div>`;
}

interface Folders { catalogue: string; photos: string }

async function drawn(file: string, asked: string[], folders: Folders, say: Say): Promise<string> {
  const catalogue = await openCatalogue(async (name) => new Uint8Array(readFileSync(path.join(folders.catalogue, name))));
  const project = projectIn(file, say);
  const { parts } = await collectionOf(project, catalogue);
  const places = placesOf(makePlan(itemsOf(parts, project.grouping), project));
  const wanted = asked.map((one) => {
    const [number, note = ''] = one.split(':');
    const part = catalogue.part(number);
    if (!part) throw new Error(say('where.unknown', { part: number }));
    return { part, note };
  });
  // The colours that one has say which photo is taken, even those of the sets that stay built.
  const { parts: owned } = await partsOfSets(project.sets.map((set) => ({ ...set, isBuilt: false })), catalogue);
  const links = await catalogue.photos(owned.filter(({ number }) => wanted.some(({ part }) => part.number === number)));
  const drawings = await catalogue.pictures(wanted.map(({ part }) => part.number));
  const pictureOf = (number: string): string => {
    const photo = path.join(folders.photos, links.get(number) ?? '');
    const isThere = links.has(number) && existsSync(photo);
    return isThere ? `data:image/jpeg;base64,${readFileSync(photo).toString('base64')}` : drawings.get(number) ?? '';
  };
  const rows = wanted.map(({ part, note }) => {
    const { number, name } = part;
    const to = places.get(number)?.map((cell) => placeDrawn(cell, project, say)).join('')
      ?? `<p>${safe(say('where.nowhere', { part: number, name }))}</p>`;
    const told = `${safe([number, note].filter(Boolean).join(' · '))}<b>${safe(sizeTold(part, say))}</b>`;
    return `<li><figure><img src="${pictureOf(number)}" alt=""><figcaption>${told}</figcaption></figure><i>→</i><div class="all">${to}</div></li>`;
  });
  return `<!doctype html><meta charset="utf-8"><style>${STYLE}</style><ul>${rows.join('')}</ul>`;
}

const { values, positionals: [file, out, ...asked] } = parseArgs({
  allowPositionals: true,
  options: { lang: { type: 'string' }, catalogue: { type: 'string', default: 'data/catalogue' }, photos: { type: 'string', default: 'data/photos' } },
});
if (!asked.length) throw new Error('node scripts/show-parts.ts <project> <picture.png> <part[:note]…> [--lang fr]');
const html = await drawn(file, asked, values, sayIn(languageOf(values.lang, process.env.YOBRIX_LANG, process.env.LANG)));
await inChrome(async (page) => {
  await page.wear({ width: WIDTH, height: 300 });
  const height = await page.run(async (text) => {
    document.open();
    document.write(text);
    document.close();
    await Promise.all([...document.images].map((one) => one.decode().catch(() => undefined)));
    return Math.ceil(document.querySelector('ul')!.getBoundingClientRect().bottom + 8);
  }, html);
  await page.wear({ width: WIDTH, height });
  await wait(200);
  await page.picture(path.resolve(out));
});
