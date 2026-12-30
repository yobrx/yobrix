// What someone, or an assistant, saw on a photo of parts: which ones, and where on it. The boxes are never written there.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Spot } from './photo-labels.ts';

/** A point, and how far around it the parts reach. */
export type Around = [...Spot, reach?: number];
export interface Group { parts?: string[]; at: Around[]; isSure?: boolean; label?: Spot }
export interface Asked { width?: number; crop?: [number, number, number, number]; light?: number; groups: Group[] }

const KINDS: { [end: string]: string } = { '.jpg': 'jpeg', '.jpeg': 'jpeg', '.png': 'png', '.webp': 'webp' };

export const askedIn = (file: string): Asked => JSON.parse(readFileSync(file, 'utf8')) as Asked;

/** A photo as an address that a page can show without asking for anything. */
export function photoIn(file: string): string {
  const kind = KINDS[path.extname(file).toLowerCase()];
  if (!kind) throw new Error(`A photo in ${Object.keys(KINDS).join(', ')}, and not ${file}`);
  return `data:image/${kind};base64,${readFileSync(file).toString('base64')}`;
}
