// Opening and saving the project. The browser keeps it at each change, so that closing the page loses nothing.
import { useEffect, useMemo, useState } from 'react';
import { type OpenFile, keepAtWork, openFile, saveFile } from '../browser/project-files.ts';
import type { Say } from '../i18n/words.ts';
import { type Project, newProject, readProject, writeProject } from '../model/project/project.ts';
import { ProjectError } from '../model/project/reader.ts';
import { whyOf } from './messages.ts';
import type { Work } from './work.ts';

const END = '.yobrix.json';
const fileName = (project: Project): string => `${project.name.trim().replace(/[\\/:*?"<>|]+/g, ' ') || 'yobrix'}${END}`;

export function useFiles({ project, replace }: Work, say: Say, tell: (text: string, isFault?: boolean) => void) {
  const [file, setFile] = useState<OpenFile | null>(null);
  const text = useMemo(() => writeProject(project), [project]);
  const isSaved = file?.text === text;
  useEffect(() => { keepAtWork(text).catch((error: unknown) => tell(say('tell.fault', { why: whyOf(error) }), true)); }, [text]);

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
    save: () => save(false),
    saveAs: () => save(true),
    startAnew: () => {
      if (!mayLeave(say('ask.new'))) return;
      setFile(null);
      replace(newProject(say('page.untitled')));
    },
    open: () => attempt(async () => {
      if (!mayLeave(say('ask.open'))) return;
      const opened = await openFile();
      if (!opened) return;
      try {
        const read = readProject(opened.text);
        replace(read);
        setFile({ ...opened, text: writeProject(read) });
      } catch (error) {
        if (!(error instanceof ProjectError)) throw error;
        tell(say(`project.${error.fault}`, { file: opened.name, where: error.where }), true);
      }
    }),
  };
}
