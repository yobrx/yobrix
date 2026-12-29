// Where the page finds the catalogue: beside it, when it is served with one, or in what the browser keeps of the files one gave it.
import { type Catalogue, type ReadFile, openCatalogue } from '../model/catalogue/catalogue.ts';
import { MAIN_FILE } from '../model/catalogue/types.ts';
import { keep, kept } from './kept.ts';

const BESIDE = 'catalogue/';
const nameOf = (file: string): string => `catalogue/${file}`;
type Bytes = Uint8Array<ArrayBuffer>;

/** Reads the files of a folder of a site. */
const at = (folder: string, ask: typeof fetch = fetch): ReadFile => async (file) => {
  const answer = await ask(folder + file);
  // A site may answer with its first page for what it does not have.
  if (!answer.ok || answer.headers.get('content-type')?.includes('text/html')) throw new Error(`${file}: ${answer.status}`);
  return new Uint8Array(await answer.arrayBuffer());
};

const opened = new Map<string, Promise<Catalogue>>();
/** The catalogue of a folder. It is read once for all those who ask for it, unless they have a way of their own to ask. */
export function catalogueAt(folder: string, ask?: typeof fetch): Promise<Catalogue> {
  const address = folder.endsWith('/') ? folder : `${folder}/`;
  if (ask) return openCatalogue(at(address, ask));
  const known = opened.get(address) ?? openCatalogue(at(address));
  opened.set(address, known);
  known.catch(() => opened.delete(address));
  return known;
}

async function given(file: string): Promise<Bytes> {
  const bytes = await kept(nameOf(file));
  if (!(bytes instanceof Uint8Array)) throw new Error(`${file} is not kept`);
  return new Uint8Array(bytes);
}

/** The catalogue there is, or null. */
export async function findCatalogue(): Promise<Catalogue | null> {
  for (const read of [given, at(BESIDE)])
    try {
      return await openCatalogue(read);
    } catch { /* The other place may have it; without any, the page asks for the files. */ }
  return null;
}

/** Keeps the files that `yobrix catalogue` made, and opens them. Fails when the main one is not among them. */
export async function takeCatalogue(files: File[]): Promise<Catalogue> {
  const own = files.filter(({ name }) => name.endsWith('.json.gz'));
  if (!own.some(({ name }) => name === MAIN_FILE)) throw new Error(MAIN_FILE);
  await Promise.all(own.map(async (file) => keep(nameOf(file.name), new Uint8Array(await file.arrayBuffer()))));
  return openCatalogue(given);
}
