// A photo of parts on a table, with a line from each one to the label of its box. It needs Chrome and the catalogue.
//
//   node scripts/label-photo.ts <project> <photo.jpg> <picture.webp> <groups.json> [--lang fr] [--catalogue folder]
//
// The groups are what someone, or an assistant, saw on the photo. The boxes are never written there: they are taken from the project.
//
//   { "width": 1500, "crop": [100, 0, 1300, 1900], "light": 1.4, "groups": [
//     { "parts": ["3040b"], "at": [[200, 560], [200, 700]] },
//     { "parts": ["60470b"], "at": [[712, 622]], "isSure": false, "label": [630, 590] },
//     { "at": [[802, 380]] } ] }
//
// `at`: the points to show, in a photo that is `width` wide (its own width when not said). `label`: where the label goes, when the place found
// for it is not good. A group without parts is not known, and gets "?". Without any group, it is a part of the photo, larger and lighter.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { languageOf, sayIn } from '../src/i18n/words.ts';
import { inChrome } from './look/chrome.ts';
import { type Frame, type Spot, placeLabels, sizeOf } from './look/photo-labels.ts';
import { type Shelf, badgeOf, openShelf, safe, takePicture } from './look/shelf.ts';

interface Group { parts?: string[]; at: Spot[]; isSure?: boolean; label?: Spot }
interface Asked { width?: number; crop?: [number, number, number, number]; light?: number; groups: Group[] }
interface Label { text: string; ground: string; ink: string; edge: string; at: Spot[]; label?: Spot; isSure: boolean }

const WIDEST = 2000;
const LINE = '#e6007e';
const DOUBT = '#e65100';
const KINDS: { [end: string]: string } = { '.jpg': 'jpeg', '.jpeg': 'jpeg', '.png': 'png', '.webp': 'webp' };

function labelOf({ parts = [], at, label, isSure = true }: Group, { project, places }: Shelf): Label {
  const badges = parts.flatMap((number) => (places.get(number) ?? []).map((place) => badgeOf(place, project)));
  const codes = [...new Set(badges.map(({ code, name }) => code || name))];
  const homeless = parts.filter((number) => !places.get(number)?.length);
  if (!codes.length || homeless.length) return { text: '?', ground: DOUBT, ink: '#fff', edge: '#fff', at, label, isSure: false };
  const [{ ground, ink, edge }] = badges;
  return { text: codes.join(' + ') + (isSure ? '' : ' ?'), ground, ink, edge: isSure ? edge : DOUBT, at, label, isSure };
}

function drawn(labels: Label[], frame: Frame): string {
  const letter = frame.width / 34;
  const middles = placeLabels(labels, frame, letter);
  const lines = labels.flatMap(({ at, isSure }, i) => at.map(([x, y]) => {
    const colour = isSure ? LINE : DOUBT;
    const line = (stroke: string, width: number) => `<path d="M${middles[i]}L${x},${y}" stroke="${stroke}" stroke-width="${letter * width}"/>`;
    const dot = `<circle cx="${x}" cy="${y}" r="${letter * 0.2}" fill="${colour}" stroke="#fff" stroke-width="${letter * 0.07}"/>`;
    return line('#fff', 0.24) + line(colour, 0.12) + dot;
  }));
  const badges = labels.map(({ text, ground, ink, edge }, i) => {
    const [x, y] = middles[i];
    const [width, height] = sizeOf(text, letter);
    const box = (more: number, fill: string) => `<rect x="${x - width / 2 - more}" y="${y - height / 2 - more}" width="${width + more * 2}"
      height="${height + more * 2}" rx="${letter * 0.3 + more}" fill="${fill}"/>`;
    return `${box(letter * 0.08, '#fff')}${box(0, edge)}${box(letter * -0.1, ground)}
      <text x="${x}" y="${y}" fill="${ink}" font-size="${letter}" text-anchor="middle" dominant-baseline="central">${safe(text)}</text>`;
  });
  return lines.join('') + badges.join('');
}

/** A small part of a photo is shown larger. */
const widthOf = ({ width }: Frame): number => Math.min(WIDEST, Math.max(width, WIDEST / 2));

function pageOf(photo: string, { width, light = 1 }: Asked, frame: Frame, labels: Label[]): string {
  const wide = widthOf(frame);
  const scale = wide / frame.width;
  const gamma = ['R', 'G', 'B'].map((one) => `<feFunc${one} type="gamma" exponent="${1 / light}"/>`).join('');
  return `<!doctype html><meta charset="utf-8"><style>*{margin:0}div{position:relative;overflow:hidden;width:${wide}px;height:${frame.height * scale}px}
img{position:absolute;width:${width! * scale}px;left:${-frame.x * scale}px;top:${-frame.y * scale}px;filter:url(#light)}
svg{position:absolute;inset:0;font:700 1px system-ui,Arial,sans-serif}</style>
<div><img src="${photo}" alt=""><svg viewBox="${frame.x} ${frame.y} ${frame.width} ${frame.height}">
<filter id="light" color-interpolation-filters="sRGB"><feComponentTransfer>${gamma}</feComponentTransfer></filter>${drawn(labels, frame)}</svg></div>`;
}

const { values, positionals: [file, photoFile, out, groupsFile] } = parseArgs({
  allowPositionals: true, options: { lang: { type: 'string' }, catalogue: { type: 'string', default: 'data/catalogue' } },
});
if (!groupsFile) throw new Error('node scripts/label-photo.ts <project> <photo.jpg> <picture.webp> <groups.json> [--lang fr]');
const kind = KINDS[path.extname(photoFile).toLowerCase()];
if (!kind) throw new Error(`A photo in ${Object.keys(KINDS).join(', ')}, and not ${photoFile}`);
const asked = JSON.parse(readFileSync(groupsFile, 'utf8')) as Asked;
const shelf = await openShelf(file, values.catalogue, sayIn(languageOf(values.lang, process.env.YOBRIX_LANG, process.env.LANG)));
const photo = `data:image/${kind};base64,${readFileSync(photoFile).toString('base64')}`;
const [wide, high] = await inChrome((page) => page.run(async (src): Promise<Spot> => {
  const image = Object.assign(new Image(), { src });
  await image.decode();
  return [image.naturalWidth, image.naturalHeight];
}, photo));
const width = asked.width ?? wide;
const [x, y, across, down] = asked.crop ?? [0, 0, width, (high * width) / wide];
const labels = asked.groups.map((group) => labelOf(group, shelf));
const frame = { x, y, width: across, height: down };
await takePicture(pageOf(photo, { ...asked, width }, frame, labels), widthOf(frame), out);
// What was drawn, to say it aloud or to check it.
labels.forEach(({ text }, i) => { console.log(`${text}\t${asked.groups[i].parts?.join(', ') ?? ''}`); });
