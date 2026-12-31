// The photo of a table and the file that says what is on it: chosen by a person, and kept by the browser until the table is clear.
import type { PhotoSize, Table } from '../model/table/table.ts';
import { keep, kept } from './kept.ts';

const NAME = 'table';
/** The form of what is kept: an older one is forgotten. */
const FORM = 1;
const WIDEST = 3400;

export interface TablePhoto extends PhotoSize { photo: Blob }
export interface KeptTable { photo: Blob; table: Table }

export function chooseTableFiles(): Promise<File[]> {
  const field = Object.assign(document.createElement('input'), { type: 'file', multiple: true, accept: 'image/*,.json,application/json' });
  return new Promise((done) => {
    field.addEventListener('change', () => done([...field.files ?? []]));
    field.addEventListener('cancel', () => done([]));
    field.click();
  });
}

export const isPhoto = ({ type }: File): boolean => type.startsWith('image/');

/** A photo that is written in a file, as a page writes one: `data:image/jpeg;base64,…`. */
export function photoWritten(text: string): Blob | null {
  const [, type, written] = /^data:(image\/[\w+-]+);base64,(.+)$/s.exec(text) ?? [];
  return written ? new Blob([Uint8Array.from(atob(written), (letter) => letter.charCodeAt(0))], { type }) : null;
}

/** The photo, no larger than needed. Drawn again, it no longer says where nor when it was taken. */
export async function developed(from: Blob): Promise<TablePhoto> {
  const image = await createImageBitmap(from);
  const scale = Math.min(1, WIDEST / image.width);
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(image.width * scale), height: Math.round(image.height * scale) });
  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const photo = await new Promise<Blob | null>((done) => { canvas.toBlob(done, 'image/jpeg', 0.88); });
  if (!photo) throw new Error('canvas');
  return { photo, width: canvas.width, height: canvas.height };
}

export const keepTable = (now: KeptTable | null): Promise<void> => keep(NAME, now && { ...now, form: FORM });
export async function keptTable(): Promise<KeptTable | null> {
  const found = await kept(NAME) as (KeptTable & { form: number }) | null | undefined;
  return found?.form === FORM ? { photo: found.photo, table: found.table } : null;
}
