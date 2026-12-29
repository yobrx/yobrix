// The tools of an assistant on the file of a project: each change is read from it and written in it at once, and can be taken back.
import { Impossible, useTool } from '../assistant/index.ts';
import type { Say } from '../i18n/words.ts';
import type { Catalogue } from '../model/catalogue/catalogue.ts';
import { writeProject } from '../model/project/project.ts';
import { projectOf, textIn, writeWhole } from './project-file.ts';

/** How many changes can be taken back. */
const STEPS = 50;

export interface Bench {
  file: string;
  catalogue: Catalogue;
  say: Say;
  /** Whether the person lets the file be changed. */
  mayWrite: boolean;
}

export class Workbench {
  readonly #bench: Bench;
  /** The texts of before and after each change made here. */
  readonly #done: { before: string; after: string }[] = [];

  constructor(bench: Bench) { this.#bench = bench; }

  get mayWrite(): boolean { return this.#bench.mayWrite; }

  /** Uses a tool, and gives what is told of it. */
  async use(name: string, asked: object = {}): Promise<object> {
    const { file, catalogue, say } = this.#bench;
    const text = textIn(file, say);
    const { told, project } = await useTool(projectOf(text, file, say), catalogue, name, asked);
    if (!project) return told;
    if (!this.mayWrite) throw new Impossible(say('assistant.readOnly'));
    // The page may have written it meanwhile: what it did is not to be lost.
    if (textIn(file, say) !== text) return this.use(name, asked);
    const after = writeProject(project);
    writeWhole(file, after);
    this.#done.push({ before: text, after });
    if (this.#done.length > STEPS) this.#done.shift();
    return told;
  }

  /** Takes back the last change made here, unless someone changed the file since. */
  undo(): object {
    const { file, say } = this.#bench;
    const last = this.#done.at(-1);
    if (!last) throw new Impossible('Nothing was changed here: there is nothing to take back');
    if (textIn(file, say) !== last.after) throw new Impossible('The file was changed by someone else since: they can take it back in the page');
    writeWhole(file, last.before);
    this.#done.pop();
    return { undone: true, changesLeft: this.#done.length };
  }
}
