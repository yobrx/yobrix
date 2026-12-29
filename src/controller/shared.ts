// The project and its file, when they are one: what is done here is written at once, and what another program writes is shown at once.
import { useEffect, useRef, useState } from 'react';
import { readShared, writeShared } from '../browser/shared-file.ts';
import { readProject, writeProject } from '../model/project/project.ts';
import { whyOf } from './messages.ts';
import type { Around } from './desk.ts';
import type { Work } from './work.ts';

/** How long after a change it is written, and how often one looks whether the file is another (ms). */
const [WRITTEN_AFTER, SEEN_EVERY] = [300, 1500];

/** `text`: the project as it is written. */
export function useShared({ change }: Work, text: string, { shared, say }: Around, tell: (text: string, isFault?: boolean) => void) {
  const [isLinked, setLinked] = useState(shared !== null);
  /** What the file holds, as far as one knows. */
  const [written, setWritten] = useState<string | null>(null);
  const live = useRef({ text, written: null as string | null, version: '', isBusy: false, isLost: false });
  live.current.text = text;

  const settled = (now: string, version: string) => {
    Object.assign(live.current, { written: now, version });
    setWritten(now);
  };
  const takeIn = async () => {
    const { version } = live.current;
    const read = await readShared(version || undefined);
    if (!read) return;
    // Known from now on, even when it cannot be read: it is told once.
    live.current.version = read.version;
    const project = readProject(read.text);
    const now = writeProject(project);
    settled(now, read.version);
    if (now === live.current.text) return;
    change(() => project);
    if (version) tell(say('tell.changedOutside'));
  };
  const meet = async () => {
    const { text: mine, written: known, version } = live.current;
    if (!version || mine === known) return takeIn();
    const next = await writeShared(mine, version);
    return next === null ? takeIn() : settled(mine, next);
  };
  const tryIt = () => {
    const now = live.current;
    if (now.isBusy) return;
    now.isBusy = true;
    meet().then(() => { now.isLost = false; }, (error: unknown) => {
      if (!now.isLost) tell(say('tell.fault', { why: whyOf(error) }), true);
      now.isLost = true;
    }).finally(() => { now.isBusy = false; });
  };
  useEffect(() => {
    if (!isLinked) return undefined;
    const every = setInterval(tryIt, SEEN_EVERY);
    return () => clearInterval(every);
  }, [isLinked]);
  useEffect(() => {
    if (!isLinked) return undefined;
    const soon = setTimeout(tryIt, WRITTEN_AFTER);
    return () => clearTimeout(soon);
  }, [isLinked, text]);
  return {
    isLinked,
    isWritten: written === text,
    /** Writes now, without waiting. */
    write: tryIt,
    /** Another project takes the place of this one: the file keeps the one it has. */
    leave: () => setLinked(false),
  };
}
