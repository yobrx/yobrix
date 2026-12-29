// The photos of the parts on this computer: those that are there, and the others, that Rebrickable is asked for when a person says so.
import { existsSync } from 'node:fs';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PHOTOS_FROM, isPhoto } from '../model/catalogue/photos.ts';

/** How many are asked for at once: a site is not to be rushed. */
const AT_ONCE = 4;
/** Milliseconds. */
const LONGEST = 20_000;

export const missingIn = (folder: string, links: string[]): string[] => links.filter((link) => !existsSync(path.join(folder, link)));

async function getPhoto(folder: string, link: string, ask: typeof fetch): Promise<void> {
  const answer = await ask(PHOTOS_FROM + link, { headers: { 'User-Agent': 'yobrix' }, signal: AbortSignal.timeout(LONGEST) });
  // One that Rebrickable no longer has does not keep the others from coming.
  if (answer.status === 404) return;
  if (!answer.ok || !answer.headers.get('content-type')?.startsWith('image/')) throw new Error(`Rebrickable: HTTP ${answer.status}`);
  const to = path.join(folder, link);
  await mkdir(path.dirname(to), { recursive: true });
  // Under another name until it is whole.
  await writeFile(`${to}.part`, new Uint8Array(await answer.arrayBuffer()));
  await rename(`${to}.part`, to);
}

/** Gets those that are not there yet. It stops at the first refusal, and keeps what came before it. */
export async function getPhotos(folder: string, links: string[], ask: typeof fetch = fetch): Promise<void> {
  const wanted = missingIn(folder, links);
  for (let at = 0; at < wanted.length; at += AT_ONCE)
    await Promise.all(wanted.slice(at, at + AT_ONCE).map((link) => getPhoto(folder, link, ask)));
}

/** The links of a request; null when it holds anything else. */
export function linksIn(text: string): string[] | null {
  try {
    const said: unknown = JSON.parse(text);
    return Array.isArray(said) && said.every((link): link is string => typeof link === 'string' && isPhoto(link)) ? said : null;
  } catch {
    return null;
  }
}
