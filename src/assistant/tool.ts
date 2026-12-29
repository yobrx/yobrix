// What a tool is: what is told of it, what it takes, and what it does. The words are for an assistant, which reads English.
import type { Project } from '../model/project/project.ts';
import type { Field } from './fields.ts';
import type { Scene } from './scene.ts';

export interface Reading {
  about: string;
  takes: Field;
  /** What was asked was checked with `takes`. */
  run: (scene: Scene, asked: object) => object | Promise<object>;
}
export interface Changing {
  about: string;
  takes: Field;
  /** The project once it is done. The one before is left as it was. */
  change: (scene: Scene, asked: object) => Project;
}
export type Tool = Reading | Changing;

/** `T`: what `takes` lets through. */
export const reads = <T extends object>({ run, ...tool }: Omit<Reading, 'run'> & { run: (scene: Scene, asked: T) => object | Promise<object> }): Reading =>
  ({ ...tool, run: (scene, asked) => run(scene, asked as T) });
export const changes = <T extends object>({ change, ...tool }: Omit<Changing, 'change'> & { change: (scene: Scene, asked: T) => Project }): Changing =>
  ({ ...tool, change: (scene, asked) => change(scene, asked as T) });
