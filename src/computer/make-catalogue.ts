// Makes the catalogue on a computer: reads the files it is made from, measures the parts, and writes what a page will read.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { Say } from '../i18n/words.ts';
import { type Source, buildCatalogue, relationsOf } from '../model/catalogue/build.ts';
import { Measurer } from '../model/ldraw/bounds.ts';
import { drawingsFor } from '../model/ldraw/drawings.ts';
import { LIBRARY, csvFile } from './sources.ts';
import { openZip } from './zip.ts';

/** The parts and what they are made of, without the finest drawings: they measure the same. */
const DRAWING = /^ldraw\/((?:parts|p)\/(?!.*\/(?:8|48|textures)\/).*\.dat)$/i;

export function makeCatalogue(from: string, to: string, say: Say, tell: (line: string) => void): void {
  const readSource = (source: Source) => gunzipSync(readFileSync(path.join(from, csvFile(source)))).toString('utf8');
  tell(say('catalogue.sources'));
  const library = openZip(readFileSync(path.join(from, LIBRARY)), (name) => DRAWING.exec(name)?.[1].toLowerCase());
  const measurer = new Measurer((file) => library.get(file)?.());
  const drawingOf = drawingsFor(relationsOf(readSource), (file) => library.has(file));
  let [parts, measured] = [0, 0];
  const files = buildCatalogue(readSource, (part) => {
    const file = drawingOf(part);
    const size = file ? measurer.measure(file) : null;
    parts++;
    if (size) measured++;
    return size;
  });
  tell(say('catalogue.measured', { measured, parts }));
  mkdirSync(to, { recursive: true });
  let bytes = 0;
  let sets = 0;
  for (const [name, file] of files) {
    const packed = gzipSync(JSON.stringify(file), { level: 9 });
    writeFileSync(path.join(to, name), packed);
    bytes += packed.length;
    if (name.startsWith('sets-')) sets += Object.keys(file).length;
  }
  tell(say('catalogue.done', { folder: to, sets, parts, size: bytes / 1e6 }));
  tell(say('catalogue.credit'));
}
