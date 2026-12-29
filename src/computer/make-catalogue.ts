// Makes the catalogue on a computer: reads the files it is made from, measures the parts, and writes what a page will read.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { Say } from '../i18n/words.ts';
import { type Source, buildCatalogue, relationsOf } from '../model/catalogue/build.ts';
import { Measurer, type ReadDrawing } from '../model/ldraw/bounds.ts';
import { drawingsFor } from '../model/ldraw/drawings.ts';
import { pictureOf } from '../model/ldraw/picture.ts';
import { Shaper } from '../model/ldraw/shapes.ts';
import { PICTURES, type Pictures, picturesFile } from '../model/catalogue/types.ts';
import { pngOf } from './png.ts';
import { LIBRARY, csvFile } from './sources.ts';
import { openZip } from './zip.ts';

/** The parts and what they are made of, without the finest drawings: they measure the same. */
const DRAWING = /^ldraw\/((?:parts|p)\/(?!.*\/(?:8|48|textures)\/).*\.dat)$/i;

/** How many points the longest side of a picture has: sharp on paper up to two centimetres. */
const SIDE = 240;

/** The files of the pictures. An empty one keeps the place of a drawing that shows nothing. */
function* picturesMade(drawings: string[], read: ReadDrawing): Generator<[string, Pictures]> {
  const shaper = new Shaper(read);
  for (let at = 0; at < drawings.length; at += PICTURES)
    yield [picturesFile(at), drawings.slice(at, at + PICTURES).map((file) => {
      const picture = pictureOf(shaper.shapesOf(file), SIDE);
      return picture ? pngOf(picture).toString('base64') : '';
    })];
}

export function makeCatalogue(from: string, to: string, say: Say, tell: (line: string) => void): void {
  const readSource = (source: Source) => gunzipSync(readFileSync(path.join(from, csvFile(source)))).toString('utf8');
  tell(say('catalogue.sources'));
  const library = openZip(readFileSync(path.join(from, LIBRARY)), (name) => DRAWING.exec(name)?.[1].toLowerCase());
  const read: ReadDrawing = (file) => library.get(file)?.();
  const measurer = new Measurer(read);
  const drawingOf = drawingsFor(relationsOf(readSource), (file) => library.has(file));
  let [parts, measured] = [0, 0];
  const { files, drawings } = buildCatalogue(readSource, (part) => {
    const file = drawingOf(part);
    const size = file ? measurer.measure(file) : null;
    parts++;
    if (size) measured++;
    return size;
  }, drawingOf);
  tell(say('catalogue.measured', { measured, parts }));
  mkdirSync(to, { recursive: true });
  let bytes = 0;
  const write = (name: string, file: object) => {
    const packed = gzipSync(JSON.stringify(file), { level: 9 });
    writeFileSync(path.join(to, name), packed);
    bytes += packed.length;
  };
  let sets = 0;
  for (const [name, file] of files) {
    write(name, file);
    if (name.startsWith('sets-')) sets += Object.keys(file).length;
  }
  tell(say('catalogue.pictures', { pictures: drawings.length }));
  for (const [name, pictures] of picturesMade(drawings, read)) write(name, pictures);
  tell(say('catalogue.done', { folder: to, sets, parts, size: bytes / 1e6 }));
  tell(say('catalogue.credit'));
}
