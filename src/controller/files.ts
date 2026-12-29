// Opening and saving the project. The browser keeps it at each change, so that closing the page loses nothing.
import { useEffect, useMemo, useState } from 'react';
import { type OpenFile, openFile, saveFile } from '../browser/project-files.ts';
import { type Project, newProject, readProject, writeProject } from '../model/project/project.ts';
import { ProjectError } from '../model/project/reader.ts';
import type { Around } from './desk.ts';
import { whyOf } from './messages.ts';
import { useShared } from './shared.ts';
import type { Work } from './work.ts';

const END = '.yobrix.json';
const fileName = (project: Project): string => `${project.name.trim().replace(/[\\/:*?"<>|]+/g, ' ') || 'yobrix'}${END}`;

export function useFiles(work: Work, around: Around, tell: (text: string, isFault?: boolean) => void) {
  const { project, replace } = work;
  const { say, keep } = around;
  const [file, setFile] = useState<OpenFile | null>(null);
  const text = useMemo(() => writeProject(project), [project]);
  const link = useShared(work, text, around, tell);
  const isSaved = link.isLinked ? link.isWritten : file?.text === text;
  useEffect(() => {
    if (!link.isLinked) keep(text, project).catch((error: unknown) => tell(say('tell.fault', { why: whyOf(error) }), true));
  }, [text, link.isLinked]);

  /** Whether one may leave this project: it is in a file, it is empty, or the person says so. */
  const mayLeave = (question: string) => isSaved || (!project.sets.length && !project.containers.length) || window.confirm(question);
  const attempt = (act: () => Promise<void>) => { act().catch((error: unknown) => tell(say('tell.fault', { why: whyOf(error) }), true)); };
  const save = (asks: boolean) => attempt(async () => {
    const saved = await saveFile(file?.name ?? fileName(project), text, asks ? undefined : file?.handle);
    if (!saved) return;
    setFile(saved);
    tell(say('tell.saved', { file: saved.name }));
  });
  return {
    isSaved,
    /** Whether the file is the one that other programs work on too. */
    isLinked: link.isLinked,
    save: () => (link.isLinked ? link.write() : save(false)),
    saveAs: () => save(true),
    startAnew: () => {
      if (!mayLeave(say('ask.new'))) return;
      link.leave();
      setFile(null);
      replace(newProject(say('page.untitled')));
    },
    open: () => attempt(async () => {
      if (!mayLeave(say('ask.open'))) return;
      const opened = await openFile();
      if (!opened) return;
      try {
        const read = readProject(opened.text);
        link.leave();
        replace(read);
        setFile({ ...opened, text: writeProject(read) });
      } catch (error) {
        if (!(error instanceof ProjectError)) throw error;
        tell(say(`project.${error.fault}`, { file: opened.name, where: error.where }), true);
      }
    }),
  };
}
