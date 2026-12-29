// The project as a file that one opens and saves, and what the browser keeps of it meanwhile.
import { keep, kept } from './kept.ts';

const AT_WORK = 'project';
const KIND = [{ description: 'YoBriX', accept: { 'application/json': ['.json'] } }];

/** A file that the browser may write again, where it can. */
interface Handle {
  name: string;
  getFile: () => Promise<File>;
  createWritable: () => Promise<{ write: (text: string) => Promise<void>; close: () => Promise<void> }>;
}
interface Pickers {
  showOpenFilePicker?: (options: object) => Promise<Handle[]>;
  showSaveFilePicker?: (options: object) => Promise<Handle>;
}
export interface OpenFile {
  name: string;
  text: string;
  handle?: Handle;
}

const pickers = (): Pickers => window as Pickers;
/** Closing the window that asks for a file is an answer, and not a fault. */
const unlessLeft = async <T>(asked: Promise<T>): Promise<T | null> => {
  try {
    return await asked;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return null;
    throw error;
  }
};

function pickByField(): Promise<File | null> {
  const field = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
  return new Promise((done) => {
    field.addEventListener('change', () => done(field.files?.[0] ?? null));
    field.addEventListener('cancel', () => done(null));
    field.click();
  });
}

export async function openFile(): Promise<OpenFile | null> {
  const { showOpenFilePicker } = pickers();
  if (!showOpenFilePicker) {
    const file = await pickByField();
    return file && { name: file.name, text: await file.text() };
  }
  const handles = await unlessLeft(showOpenFilePicker({ types: KIND }));
  if (!handles) return null;
  const [handle] = handles;
  return { name: handle.name, text: await (await handle.getFile()).text(), handle };
}

function download(name: string, text: string): void {
  const address = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: address, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(address), 1000);
}

/** Writes the same file again, asks for one, or downloads it where the browser cannot do better; null when the person gave up. */
export async function saveFile(name: string, text: string, handle?: Handle): Promise<OpenFile | null> {
  const { showSaveFilePicker } = pickers();
  if (!handle && !showSaveFilePicker) {
    download(name, text);
    return { name, text };
  }
  const to = handle ?? await unlessLeft(showSaveFilePicker!({ suggestedName: name, types: KIND }));
  if (!to) return null;
  const file = await to.createWritable();
  await file.write(text);
  await file.close();
  return { name: to.name, text, handle: to };
}

export const keepAtWork = (text: string): Promise<void> => keep(AT_WORK, text);
export async function atWork(): Promise<string | null> {
  const text = await kept(AT_WORK);
  return typeof text === 'string' ? text : null;
}
