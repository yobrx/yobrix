// The file that `yobrix page <project>` serves: the page writes in it, and sees at once what another program writes there.

/** What the server says of it, in the page itself. */
export interface SharedFile {
  name: string;
  /** What starts the server of an assistant on this file, in a terminal. */
  command: string;
}

const PLACE = 'project';

export function sharedFile(): SharedFile | null {
  const said = document.querySelector<HTMLMetaElement>('meta[name=yobrix-project]')?.content;
  return said ? JSON.parse(said) as SharedFile : null;
}

const versionOf = (answer: Response): string => answer.headers.get('etag') ?? '';

/** The text of the file, and which one it is; null when it is still `version`. */
export async function readShared(version?: string): Promise<{ text: string; version: string } | null> {
  const answer = await fetch(PLACE, { cache: 'no-store', headers: version ? { 'if-none-match': version } : {} });
  if (answer.status === 304) return null;
  if (!answer.ok) throw new Error(await answer.text());
  return { text: await answer.text(), version: versionOf(answer) };
}

/** Writes the file, unless it is no longer `version`: gives the new one, or null when someone else wrote meanwhile. */
export async function writeShared(text: string, version: string): Promise<string | null> {
  const answer = await fetch(PLACE, { method: 'PUT', body: text, headers: { 'content-type': 'application/json', 'if-match': version } });
  if (answer.status === 412) return null;
  if (!answer.ok) throw new Error(await answer.text());
  return versionOf(answer);
}
