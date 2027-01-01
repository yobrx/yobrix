// The parts of a photo, looked at again before one trusts their names: each one large, on the photo as it is, beside the drawing of the
// part it was said to be. What lies around it stays: a handle or a clip taken for the part next to it is seen there, and nowhere else.
// It needs Chrome and the catalogue.
//
//   node scripts/read-again.ts <photo.jpg> <pictures.png> <groups.json> [--catalogue folder]
//
// The groups are those of `label-photo.ts`. Many parts make several pictures: pictures-1.png, pictures-2.png…
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { openCatalogue } from '../src/model/catalogue/catalogue.ts';
import { inChrome } from './look/chrome.ts';
import { type Group, askedIn, photoIn } from './look/groups.ts';
import { safe, takePicture } from './look/shelf.ts';

const [TILE, ACROSS, DOWN] = [240, 8, 6];
/** How much of what is around a part is seen, in times its reach on each side. */
const AROUND = 1.6;
/** The part of the width that a part reaches when nothing was said. */
const REACH = 1 / 25;

const widthOf = (src: string): Promise<number> => inChrome((page) => page.run(async (from) => {
  const image = Object.assign(new Image(), { src: from });
  await image.decode();
  return image.naturalWidth;
}, src));

/** One line for each part that was seen, in the order of the numbers: those said to be the same are compared with each other. */
const seenIn = (groups: Group[]) => groups
  .flatMap(({ parts = [], isSure = true, at }) => at.map(([x, y, reach]) => ({ x, y, reach, parts, isSure })))
  .toSorted((one, other) => (one.parts[0] ?? '').localeCompare(other.parts[0] ?? '', 'en', { numeric: true }));
type Seen = ReturnType<typeof seenIn>[number];

function tileOf({ x, y, reach, parts, isSure }: Seen, width: number, drawings: Map<string, string>): string {
  const scale = TILE / (2 * AROUND * (reach ?? width * REACH));
  const style = `background-size:${width * scale}px auto;background-position:${TILE / 2 - x * scale}px ${TILE / 2 - y * scale}px`;
  const drawn = parts.flatMap((part) => drawings.get(part) ?? []).map((src) => `<img src="${src}" alt="">`).join('');
  const told = `${parts.join(' + ')}${isSure && parts.length ? '' : ' ?'} (${Math.round(x)}, ${Math.round(y)})`;
  return `<li style="${style}"><b>${safe(told)}</b><p>${drawn}</p></li>`;
}

const { values, positionals: [photoFile, out, groupsFile] } = parseArgs({
  allowPositionals: true, options: { catalogue: { type: 'string', default: 'data/catalogue' } },
});
if (!groupsFile) throw new Error('node scripts/read-again.ts <photo.jpg> <pictures.png> <groups.json> [--catalogue folder]');
const { groups, width: told } = askedIn(groupsFile);
const photo = photoIn(photoFile);
const width = told ?? await widthOf(photo);
const catalogue = await openCatalogue(async (name) => new Uint8Array(readFileSync(path.join(values.catalogue, name))));
const all = seenIn(groups);
if (!all.length) throw new Error(`No group in ${groupsFile}`);
const drawings = await catalogue.pictures([...new Set(all.flatMap(({ parts }) => parts))]);
const style = `*{box-sizing:border-box;margin:0}ul{display:grid;grid-template-columns:repeat(${ACROSS},${TILE}px);list-style:none;padding:0}
li{position:relative;height:${TILE}px;border:1px solid #000;background:#111 url("${photo}") no-repeat}
b{position:absolute;left:0;top:0;padding:1px 5px;background:#000a;color:#fff;font:13px system-ui,Arial,sans-serif}
p{position:absolute;right:0;bottom:0;display:flex}p img{width:76px;height:64px;object-fit:contain;background:#fff}i img{width:1px;height:1px}`;
const { dir, name, ext } = path.parse(out);
const sheets = Math.ceil(all.length / (ACROSS * DOWN));
for (let i = 0; i < sheets; i += 1) {
  const tiles = all.slice(i * ACROSS * DOWN, (i + 1) * ACROSS * DOWN).map((seen) => tileOf(seen, width, drawings));
  // The photo is also there as an image: the picture is taken once it is read.
  const html = `<!doctype html><meta charset="utf-8"><style>${style}</style><ul>${tiles.join('')}</ul><i><img src="${photo}" alt=""></i>`;
  const file = path.join(dir, sheets > 1 ? `${name}-${i + 1}${ext}` : `${name}${ext}`);
  await takePicture(html, TILE * ACROSS, file);
  console.log(file);
}
