#!/usr/bin/env node
// `yobrix`, in a terminal.
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { type Say, languageOf, sayIn } from '../i18n/words.ts';
import { type Catalogue, openCatalogue } from '../model/catalogue/catalogue.ts';
import { MAIN_FILE } from '../model/catalogue/types.ts';
import { partsOfSets } from '../model/parts/parts.ts';
import { itemsOf } from '../model/plan/items.ts';
import { placesOf } from '../model/plan/places.ts';
import { makePlan } from '../model/plan/plan.ts';
import { type Project, newProject, readProject, writeProject } from '../model/project/project.ts';
import { ProjectError } from '../model/project/reader.ts';
import { makeCatalogue } from './make-catalogue.ts';
import { PORT, isBuilt, servePage } from './page.ts';
import { completeSources } from './sources.ts';
import { placesTold, planTold } from '../told/plan.ts';

const CATALOGUE = 'data/catalogue';
const SOURCES = 'data/sources';

/** What went wrong and that the person can mend: it is said without the trace of the program. */
class Refusal extends Error {}

function projectIn(file: string, say: Say): Project {
  let text: string;
  try {
    text = readFileSync(file, 'utf8');
  } catch (error) {
    throw new Refusal(say('project.unreadable', { file, why: error instanceof Error ? error.message : String(error) }));
  }
  try {
    return readProject(text);
  } catch (error) {
    if (error instanceof ProjectError) throw new Refusal(say(`project.${error.fault}`, { file, where: error.where }));
    throw error;
  }
}

async function catalogueIn(folder: string, say: Say): Promise<Catalogue> {
  if (!existsSync(path.join(folder, MAIN_FILE))) throw new Refusal(say('catalogue.missing', { folder }));
  return openCatalogue(async (name) => new Uint8Array(await readFile(path.join(folder, name))));
}

async function planned(project: Project, catalogue: Catalogue) {
  const collection = await partsOfSets(project.sets, catalogue);
  return { collection, plan: makePlan(itemsOf(collection.parts, project.grouping), project) };
}

async function where(project: Project, part: string, catalogue: Catalogue, say: Say): Promise<string> {
  const known = catalogue.part(part);
  if (!known) throw new Refusal(say('where.unknown', { part }));
  const cells = placesOf((await planned(project, catalogue)).plan).get(part);
  const said = { part, name: known.name };
  return cells ? say('where.here', { ...said, places: placesTold(cells, project, say) }) : say('where.nowhere', said);
}

/** Does what is asked, and gives the code to leave with. */
export async function run(words: string[], say: Say, tell: (line: string) => void): Promise<number> {
  const { values, positionals: [command, file, part] } = parseArgs({
    args: words, allowPositionals: true, options: { catalogue: { type: 'string' }, from: { type: 'string' }, to: { type: 'string' }, port: { type: 'string' } },
  });
  const folder = values.catalogue ?? CATALOGUE;
  if (command === 'catalogue') {
    const from = values.from ?? SOURCES;
    await completeSources(from, say, tell);
    makeCatalogue(from, values.to ?? CATALOGUE, say, tell);
  } else if (command === 'page') {
    if (!isBuilt()) throw new Refusal(say('page.notBuilt'));
    const port = Number(values.port ?? PORT);
    try {
      await servePage(folder, port);
    } catch (error) {
      throw new Refusal(say('page.notServed', { port: String(port), why: error instanceof Error ? error.message : String(error) }));
    }
    tell(say('page.served', { address: `http://localhost:${port}` }));
  } else if (command === 'new' && file) {
    if (existsSync(file)) throw new Refusal(say('project.exists', { file }));
    writeFileSync(file, writeProject(newProject(path.basename(file).replace(/\..*$/, ''))));
    tell(say('project.written', { file }));
  } else if (command === 'plan' && file) {
    const project = projectIn(file, say);
    const { plan, collection } = await planned(project, await catalogueIn(folder, say));
    for (const line of planTold(plan, project, collection, say)) tell(line);
  } else if (command === 'where' && file && part) tell(await where(projectIn(file, say), part, await catalogueIn(folder, say), say));
  else {
    tell(say('usage'));
    return command ? 1 : 0;
  }
  return 0;
}

/** Whether it was started by itself, and not taken by another file; npm starts it through a link. */
const isStarted = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isStarted) {
  const { YOBRIX_LANG, LC_ALL, LANG } = process.env;
  try {
    process.exitCode = await run(process.argv.slice(2), sayIn(languageOf(YOBRIX_LANG, LC_ALL, LANG)), (line) => process.stdout.write(`${line}\n`));
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}
