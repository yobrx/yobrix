#!/usr/bin/env node
// `yobrix`, in a terminal.
import { existsSync, realpathSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { TOOLS_TOLD } from '../assistant/index.ts';
import { type Say, languageOf, sayIn } from '../i18n/words.ts';
import { type Catalogue, openCatalogue } from '../model/catalogue/catalogue.ts';
import { MAIN_FILE } from '../model/catalogue/types.ts';
import { itemsOf } from '../model/plan/items.ts';
import { placesOf } from '../model/plan/places.ts';
import { makePlan } from '../model/plan/plan.ts';
import { listBySet, readLines } from '../model/print/lists.ts';
import { collectionOf } from '../model/project/collection.ts';
import { type Project, newProject, writeProject } from '../model/project/project.ts';
import { makeCatalogue } from './make-catalogue.ts';
import { serveAssistant } from './mcp.ts';
import { PORT, isBuilt, servePage } from './page.ts';
import { Refusal, projectIn, whyOf } from './project-file.ts';
import { completeSources } from './sources.ts';
import { colourBoxesTold } from '../told/colours.ts';
import { csvByNumber, csvByPlace, csvBySet } from '../told/csv.ts';
import { placesTold, planTold } from '../told/plan.ts';
import { Workbench } from './workbench.ts';

const CATALOGUE = 'data/catalogue';
const SOURCES = 'data/sources';
const PHOTOS = 'data/photos';

async function catalogueIn(folder: string, say: Say): Promise<Catalogue> {
  if (!existsSync(path.join(folder, MAIN_FILE))) throw new Refusal(say('catalogue.missing', { folder }));
  return openCatalogue(async (name) => new Uint8Array(await readFile(path.join(folder, name))));
}

async function planned(project: Project, catalogue: Catalogue) {
  const collection = await collectionOf(project, catalogue);
  return { collection, plan: makePlan(itemsOf(collection.parts, project.grouping), project) };
}

async function where(project: Project, part: string, catalogue: Catalogue, say: Say): Promise<string> {
  const known = catalogue.part(part);
  if (!known) throw new Refusal(say('where.unknown', { part }));
  const cells = placesOf((await planned(project, catalogue)).plan).get(part);
  const said = { part, name: known.name };
  return cells ? say('where.here', { ...said, places: placesTold(cells, project, say) }) : say('where.nowhere', said);
}

const PRINTED = ['number', 'set', 'place'] as const;

async function list(project: Project, by: string, catalogue: Catalogue, say: Say): Promise<string> {
  const { plan, collection } = await planned(project, catalogue);
  const { contents, lines } = await readLines({ project, plan, collection }, catalogue);
  if (by === 'number') return csvByNumber(lines, project, say);
  if (by === 'place') return csvByPlace(contents, plan, project, say);
  if (by === 'set') return csvBySet(await listBySet(project.sets, lines, catalogue), project, say);
  throw new Refusal(say('list.unknown', { by, known: PRINTED.join(', ') }));
}

/** A word of a command, as a terminal takes it back. */
const quoted = (word: string): string => (/^[\w./:@-]+$/.test(word) ? word : `'${word.replaceAll("'", "'\\''")}'`);
const commandFor = (file: string, folder: string): string =>
  ['node', fileURLToPath(import.meta.url), 'mcp', path.resolve(file), '--catalogue', path.resolve(folder)].map(quoted).join(' ');

async function page(file: string | undefined, { port, folder, photos }: Options, say: Say, tell: Tell): Promise<void> {
  if (!isBuilt()) throw new Refusal(say('page.notBuilt'));
  if (file) projectIn(file, say);
  try {
    await servePage({ catalogue: folder, photos, say, ...(file && { project: file, command: commandFor(file, folder) }) }, port);
  } catch (error) {
    throw new Refusal(say('page.notServed', { port: String(port), why: whyOf(error) }));
  }
  tell(say('page.served', { address: `http://localhost:${port}` }));
}

function askedIn(words: string, say: Say): object {
  try {
    const asked: unknown = JSON.parse(words);
    if (typeof asked === 'object' && asked !== null) return asked;
  } catch { /* It is said below. */ }
  throw new Refusal(say('do.notJson'));
}

const toolsTold = (): string => TOOLS_TOLD.map(({ name, about, takes }) => `${name}\n    ${about}\n    ${JSON.stringify(takes)}`).join('\n');

const OPTIONS = {
  catalogue: { type: 'string' }, from: { type: 'string' }, to: { type: 'string' }, port: { type: 'string' }, by: { type: 'string' }, write: { type: 'boolean' },
  photos: { type: 'string' },
} as const;
const readWords = (words: string[]) => parseArgs({ args: words, allowPositionals: true, options: OPTIONS });

type Tell = (line: string) => void;
interface Options {
  folder: string;
  photos: string;
  port: number;
  from: string;
  to: string;
  by: string;
  mayWrite: boolean;
}
type Command = (words: string[], options: Options, say: Say, tell: Tell) => Promise<void> | void;

/** By name: how many words each one needs, and what it does. */
const COMMANDS = new Map<string, [number, Command]>(Object.entries({
  catalogue: [0, async (_, { from, to }, say, tell) => {
    await completeSources(from, say, tell);
    makeCatalogue(from, to, say, tell);
  }],
  page: [0, ([file], options, say, tell) => page(file, options, say, tell)],
  new: [1, ([file], _, say, tell) => {
    if (existsSync(file)) throw new Refusal(say('project.exists', { file }));
    writeFileSync(file, writeProject(newProject(path.basename(file).replace(/\..*$/, ''))));
    tell(say('project.written', { file }));
  }],
  plan: [1, async ([file], { folder }, say, tell) => {
    const project = projectIn(file, say);
    if (project.mode === 'kids') return colourBoxesTold(project, say).forEach(tell);
    const { plan, collection } = await planned(project, await catalogueIn(folder, say));
    for (const line of planTold(plan, project, collection, say)) tell(line);
  }],
  where: [2, async ([file, part], { folder }, say, tell) => {
    tell(await where(projectIn(file, say), part, await catalogueIn(folder, say), say));
  }],
  list: [1, async ([file], { folder, by }, say, tell) => {
    tell((await list(projectIn(file, say), by, await catalogueIn(folder, say), say)).trimEnd());
  }],
  tools: [0, (_words, _options, _say, tell) => tell(toolsTold())],
  do: [2, async ([file, tool, asked = '{}'], { folder }, say, tell) => {
    const bench = new Workbench({ file, catalogue: await catalogueIn(folder, say), say, mayWrite: true });
    tell(JSON.stringify(await bench.use(tool, askedIn(asked, say)), null, 2));
  }],
  mcp: [1, async ([file], { folder, mayWrite }, say, tell) => {
    projectIn(file, say);
    await serveAssistant(new Workbench({ file, catalogue: await catalogueIn(folder, say), say, mayWrite }), process.stdin, tell);
  }],
} satisfies Record<string, [number, Command]>));

/** Does what is asked, and gives the code to leave with. */
export async function run(words: string[], say: Say, tell: Tell): Promise<number> {
  const { values, positionals: [name, ...others] } = readWords(words);
  const [needs, command] = COMMANDS.get(name ?? '') ?? [];
  if (!command || needs === undefined || others.length < needs) {
    tell(say('usage'));
    return name ? 1 : 0;
  }
  await command(others, {
    folder: values.catalogue ?? CATALOGUE, photos: values.photos ?? PHOTOS,
    port: Number(values.port ?? PORT), from: values.from ?? SOURCES, to: values.to ?? CATALOGUE,
    by: values.by ?? 'number', mayWrite: values.write ?? false,
  }, say, tell);
  return 0;
}

/** Whether it was started by itself, and not taken by another file; npm starts it through a link. */
const isStarted = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isStarted) {
  const { YOBRIX_LANG, LC_ALL, LANG } = process.env;
  // Whoever reads it may have enough, as `head` does.
  process.stdout.on('error', ({ code }: NodeJS.ErrnoException) => process.exit(code === 'EPIPE' ? 0 : 1));
  try {
    process.exitCode = await run(process.argv.slice(2), sayIn(languageOf(YOBRIX_LANG, LC_ALL, LANG)), (line) => process.stdout.write(`${line}\n`));
  } catch (error) {
    process.stderr.write(`${whyOf(error)}\n`);
    process.exitCode = 1;
  }
}
