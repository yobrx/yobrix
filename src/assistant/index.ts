// What an assistant can do with a project, for whoever brings one: the command line, the server of `yobrix mcp`, another application.
import { type Project, readProject, writeProject } from '../model/project/project.ts';
import type { Catalogue } from '../model/catalogue/catalogue.ts';
import { CHANGING } from './changing.ts';
import { wrongIn, yes } from './fields.ts';
import { READING } from './reading.ts';
import { Impossible, cellSaid, changesBetween, partsSaid, receivingBetween, sceneOf, summaryOf } from './scene.ts';
import type { Tool } from './tool.ts';

export { Impossible };

const TOOLS = new Map<string, Tool>(Object.entries({ ...READING, ...CHANGING }));
const TRY = 'onlyTry';
/** The most cells that are told after a change. */
const MOST = 40;

export interface ToolTold {
  name: string;
  about: string;
  /** What it takes, in JSON Schema. */
  takes: object;
  changes: boolean;
}

export const TOOLS_TOLD: ToolTold[] = [...TOOLS].map(([name, tool]) => {
  const { about, takes } = tool;
  const changes = 'change' in tool;
  const tries = { [TRY]: yes('Says what it would change, and changes nothing') };
  return { name, about, changes, takes: changes ? { ...takes, properties: { ...takes.properties, ...tries } } : takes };
});

export interface Used {
  told: object;
  /** The project once it is changed; null when it is not. */
  project: Project | null;
}

/** Uses a tool. Fails with an `Impossible` when what is asked cannot be done. */
export async function useTool(project: Project, catalogue: Catalogue, name: string, given: object = {}): Promise<Used> {
  const tool = TOOLS.get(name);
  if (!tool) throw new Impossible(`There is no tool "${name}". Those there are: ${[...TOOLS.keys()].join(', ')}`);
  const { [TRY]: onlyTry = false, ...asked } = given as Record<string, unknown>;
  const wrong = wrongIn(tool.takes, asked) ?? (typeof onlyTry === 'boolean' ? null : `${TRY} has to be a boolean`);
  if (wrong) throw new Impossible(wrong);
  const isTried = onlyTry === true;
  const before = await sceneOf(project, catalogue);
  if ('run' in tool) return { told: await tool.run(before, asked), project: null };
  // What a file cannot hold is refused before it is written.
  const next = readProject(writeProject(tool.change(before, asked)));
  if (writeProject(next) === writeProject(project)) return { told: { changed: false }, project: null };
  const after = await sceneOf(next, catalogue);
  const cells = changesBetween(before, after);
  return {
    told: {
      changed: !isTried, ...(isTried && { onlyTried: true }), before: summaryOf(before), after: summaryOf(after),
      boxesThatReceivePieces: receivingBetween(before, after), cellsThatHoldSomethingElse: cells.length,
      cells: cells.slice(0, MOST).map((cell) => ({
        ...cellSaid(after, cell), parts: partsSaid(cell).map(({ number, quantity }) => `${quantity} × ${number}`),
      })),
    },
    project: isTried ? null : next,
  };
}
