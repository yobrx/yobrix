// The files the catalogue is made from. YoBriX does not bring them: each computer asks Rebrickable and LDraw for its own.
import { createWriteStream, existsSync } from 'node:fs';
import { mkdir, rename } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream } from 'node:stream/web';
import { SOURCES } from '../model/catalogue/build.ts';
import type { Say } from '../i18n/words.ts';

export const LIBRARY = 'complete.zip';
const REBRICKABLE = 'https://cdn.rebrickable.com/media/downloads/';
const LDRAW = 'https://library.ldraw.org/library/updates/';

export const csvFile = (source: string): string => `${source}.csv.gz`;

async function download(folder: string, file: string, url: string): Promise<void> {
  const answer = await fetch(url, { headers: { 'User-Agent': 'yobrix' } });
  if (!answer.ok || !answer.body) throw new Error(`HTTP ${answer.status}`);
  const to = path.join(folder, file);
  // Under another name until it is whole: a file cut short would be taken for a good one the next time.
  await pipeline(Readable.fromWeb(answer.body as ReadableStream), createWriteStream(`${to}.part`));
  await rename(`${to}.part`, to);
}

/** Downloads what is not there yet, and only that. */
export async function completeSources(folder: string, say: Say, tell: (line: string) => void): Promise<void> {
  await mkdir(folder, { recursive: true });
  const wanted = [...SOURCES.map((source) => ({ file: csvFile(source), from: REBRICKABLE })), { file: LIBRARY, from: LDRAW }];
  for (const { file, from } of wanted) {
    if (existsSync(path.join(folder, file))) continue;
    tell(say('catalogue.download', { file, from }));
    try {
      await download(folder, file, from + file);
    } catch (error) {
      throw new Error(say('catalogue.refused', { file, from, why: error instanceof Error ? error.message : String(error) }));
    }
  }
}
