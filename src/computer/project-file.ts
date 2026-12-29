// The file of a project on the disk: read, written in one go, and told apart from what others wrote in it.
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync, renameSync, statSync, writeFileSync } from 'node:fs';
import type { Say } from '../i18n/words.ts';
import { type Project, readProject } from '../model/project/project.ts';
import { ProjectError } from '../model/project/reader.ts';

/** What went wrong and that the person can mend: it is said without the trace of the program. */
export class Refusal extends Error {}

export const whyOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export function textIn(file: string, say: Say): string {
  try {
    return readFileSync(file, 'utf8');
  } catch (error) {
    throw new Refusal(say('project.unreadable', { file, why: whyOf(error) }));
  }
}

/** `file`: how it is named when it is not a project. */
export function projectOf(text: string, file: string, say: Say): Project {
  try {
    return readProject(text);
  } catch (error) {
    if (error instanceof ProjectError) throw new Refusal(say(`project.${error.fault}`, { file, where: error.where }));
    throw error;
  }
}

export const projectIn = (file: string, say: Say): Project => projectOf(textIn(file, say), file, say);

/** Two texts have the same version only when they are the same. */
export const versionOf = (text: string): string => `"${createHash('sha256').update(text).digest('hex').slice(0, 24)}"`;

/** Whoever reads it meanwhile has the text of before or this one, never half of it. */
export function writeWhole(file: string, text: string): void {
  // A link stays a link.
  const real = realpathSync(file);
  const beside = `${real}.${process.pid}.part`;
  writeFileSync(beside, text, { mode: statSync(real).mode });
  renameSync(beside, real);
}
