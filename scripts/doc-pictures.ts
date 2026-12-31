// Takes the pictures of the documentation and films its gestures, for real, in the page as it is built: `docs/images` for the English pages,
// `docs/fr/images` for the French ones. `npm run build` first; it needs Chrome, ffmpeg, Poppler for the sheets of PDF, and `data/catalogue`.
//
//   node scripts/doc-pictures.ts [names of scenes…] [--lang fr]
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { servePage } from '../src/computer/page.ts';
import { Workbench } from '../src/computer/workbench.ts';
import { type Key, type Language, type Say, sayIn } from '../src/i18n/words.ts';
import { openCatalogue } from '../src/model/catalogue/catalogue.ts';
import { type Project, newProject, writeProject } from '../src/model/project/project.ts';
import { readTable } from '../src/model/table/table.ts';
import { type Page, type Point, type Screen, inChrome, wait } from './look/chrome.ts';
import { photoIn } from './look/groups.ts';
import { Hand } from './look/hand.ts';
import { playroom } from './look/playroom.ts';
import { openShelf } from './look/shelf.ts';
import { toyTable } from './look/toy-table.ts';

const CATALOGUE = 'data/catalogue';
const folderOf = (lang: Language): string => (lang === 'en' ? 'docs/images' : `docs/${lang}/images`);
const DESK: Screen = { width: 1280, height: 800 };
const FILMED: Screen = { width: 1200, height: 800 };
const PHONE: Screen = { width: 390, height: 780, isPhone: true };

interface Shown { page: Page; say: Say; file: string }
interface Scene {
  screen: Screen;
  /** What is after the address of the page. */
  asked?: string;
  /** The sheet of the PDF that is shown, in place of the screen. */
  sheet?: number;
  project?: (project: Project) => Project;
  act?: (shown: Shown) => Promise<void>;
  film?: (hand: Hand, shown: Shown) => Promise<void>;
}

/** The middle of the nth thing that has this selector and says these words. */
async function at(page: Page, selector: string, words = '', nth = 0): Promise<Point> {
  const found = await page.run((wanted, text, index) => {
    const all = [...document.querySelectorAll<HTMLElement>(wanted)]
      .filter((one) => one.checkVisibility() && [one.innerText, one.title, one.ariaLabel].some((said) => said?.includes(text)));
    const one = all.at(index);
    one?.scrollIntoView({ block: 'nearest' });
    const box = one?.getBoundingClientRect();
    return box && [box.left + box.width / 2, box.top + box.height / 2] as Point;
  }, selector, words, nth);
  if (!found) throw new Error(`Nothing is ${selector} “${words}”`);
  return found;
}
async function press(page: Page, selector: string, words = '', nth = 0): Promise<void> {
  const to = await at(page, selector, words, nth);
  await page.mouse('mousePressed', to, 1);
  await page.mouse('mouseReleased', to);
  await wait(500);
}
const tab = ({ page, say }: Shown, key: Key) => press(page, '[role=tab]', say(key));
const cellNamed = (page: Page, code: string): Promise<{ name: string; at: Point }> => page.run((wanted) => {
  const one = [...document.querySelectorAll<HTMLElement>('.cell')].find((x) => x.querySelector('.code')?.textContent === wanted)!;
  one.scrollIntoView({ block: 'nearest' });
  const { left, top, width, height } = one.getBoundingClientRect();
  return { name: one.querySelector('.what')!.textContent, at: [left + width / 2, top + height / 2] as Point };
}, code);
const cell = async (page: Page, code: string) => (await cellNamed(page, code)).at;
const pictured = async ({ page }: Shown) => {
  await page.until('.sheet, .list');
  await page.run(() => Promise.all([...document.images].map((one) => one.decode().catch(() => undefined))).then(() => undefined));
};
const boxesOnly = (project: Project): Project => ({ ...project, labels: { faces: { case: {}, bag: {} } } });
const lidOnly = (project: Project): Project => ({ ...project, labels: { paper: 'A3', faces: { case: { lid: 'both' }, box: {}, bag: {} } } });

/** What a script draws of the table of toys, in place of the page. */
interface Drawing { script: string; asked: (table: { photo: string; groups: string }, to: string) => string[] }

/** The table of toys, in a folder of its own. */
async function toys(file: string, folder: string, say: Say) {
  const { photo, asked } = await toyTable(await openShelf(file, CATALOGUE, say), folder);
  const groups = path.join(folder, 'groups.json');
  writeFileSync(groups, JSON.stringify(asked));
  return { photo, groups, asked };
}

/** Puts the table in what the browser keeps, as if one had opened it, then shows it. */
async function openTable({ page, say, file }: Shown): Promise<void> {
  const { photo, asked } = await toys(file, path.dirname(file), say);
  const size = { width: asked.width!, height: 1000 };
  await page.run(async (written, table) => {
    const photo = await (await fetch(written)).blob();
    const base = await new Promise<IDBDatabase>((done) => {
      const opened = indexedDB.open('yobrix', 1);
      opened.onsuccess = () => done(opened.result);
    });
    const writing = base.transaction('kept', 'readwrite');
    writing.objectStore('kept').put({ form: 1, photo, table }, 'table');
    await new Promise((done) => { writing.oncomplete = done; });
    base.close();
  }, photoIn(photo), readTable({ width: size.width, groups: asked.groups }, size));
  await press(page, '.bar.tools .btn', say('table.tidy'));
  await page.until('.tidy-near .near');
  // The table without its parts is drawn meanwhile.
  await wait(3000);
}

/** Presses as many times as it takes: all the parts of a box are seen before it is done. */
const putAwayBoxes = (page: Page, count: number): Promise<void> => page.run(async (boxes) => {
  while (document.querySelector<HTMLProgressElement>('.tidy-here > progress')!.value < boxes) {
    document.querySelector<HTMLButtonElement>('.tidy-side > nav > :last-child')!.click();
    await new Promise((done) => { setTimeout(done, 900); });
  }
}, count);

/** A sheet of a PDF, as it comes out of the printer. */
const printed = (asked: string, sheet = 1, project?: Scene['project']): Scene => ({ screen: DESK, asked: `?print=${asked}`, sheet, project, act: pictured });

/** A child's room: two crates and four boxes, and some stars already. */
const bedroom = (): Project => ({
  ...newProject('Room'), mode: 'kids', play: { stars: { red: 2, orange: 1, yellow: 1, green: 1, blue: 1 }, cups: 0 },
  containers: [
    { id: 'crate', name: 'Crate', count: 2, cells: 1, litres: 38, inside: null, unitCodes: { 1: 'A', 2: 'B' } },
    { id: 'box', name: 'Box', count: 4, cells: 1, litres: 10, inside: null, unitCodes: { 1: 'C', 2: 'D', 3: 'E', 4: 'F' } },
  ],
});

const SCENES: Record<string, Scene> = {
  // The browser takes a moment to know its voices.
  kids: { screen: { width: 1000, height: 760 }, project: bedroom, act: ({ page }) => page.until('.kids-bar [aria-pressed]') },
  'pdf-colours': printed('colours', 1, bedroom),
  'pdf-boxes': printed('boxes'), 'pdf-tree': printed('tree'), 'pdf-tree-answers': printed('tree', 2), 'pdf-pictures': printed('inPictures'),
  'pdf-by-number': printed('byNumber'), 'pdf-by-place': printed('byPlace'), 'pdf-by-set': printed('bySet'),
  'pdf-labels': printed('labels', 1, boxesOnly),
  page: { screen: DESK, act: async (shown) => {
    await press(shown.page, '.cell', '', 18);
    await tab(shown, 'panel.cell');
  } },
  dark: { screen: { ...DESK, isDark: true }, act: async (shown) => {
    await press(shown.page, '.cell', '', 14);
    await tab(shown, 'panel.cell');
  } },
  labels: { screen: DESK, asked: '?print=labels', project: boxesOnly, act: pictured },
  lid: { screen: { width: 1280, height: 860 }, asked: '?print=labels', project: lidOnly, act: pictured },
  list: { screen: DESK, asked: '?print=byPlace', act: pictured },
  rules: { screen: DESK, act: (shown) => tab(shown, 'panel.rules') },
  'phone-boxes': { screen: PHONE },
  'phone-search': { screen: PHONE, act: async ({ page }) => {
    await press(page, '.search input');
    await page.write('3023');
    await wait(500);
  } },
  'phone-sets': { screen: PHONE, act: (shown) => tab(shown, 'panel.sets') },
  'find-a-part': { screen: FILMED, act: (shown) => tab(shown, 'panel.parts'), film: async (hand, { page }) => {
    await hand.press(await at(page, '.search input'));
    await hand.write('flower');
    await page.until('.find-picture img');
    await hand.see(1500);
    await hand.press(await at(page, '.find-place', 'B19'));
  } },
  'move-by-hand': { screen: FILMED, film: async (hand, { page, say }) => {
    await hand.press(await cell(page, 'A14'));
    await hand.drag(await cell(page, 'A14'), await cell(page, 'A9'));
    await hand.press(await at(page, '.bar.tools .btn', say('do.undo')));
  } },
  'tidy-a-table': { screen: FILMED, act: openTable, film: async (hand, { page, say }) => {
    await hand.see(1500);
    for (let i = 0; i < 4; i++) await hand.press(await at(page, '.tidy-side .main', say('tidy.next')));
    await hand.press(await at(page, '.near'));
    await hand.see(1200);
  } },
  'phone-table': { screen: PHONE, act: async (shown) => {
    await openTable(shown);
    await putAwayBoxes(shown.page, 4);
  } },
  'phone-collect': { screen: PHONE, act: async ({ page, say }) => {
    await press(page, '.bar.tools .btn', say('pick.title'));
    await press(page, '.pick-choose li .btn');
    await page.until('.pick-load img');
    await press(page, '.pick-load:not(.away) .pick-take');
    await press(page, '.pick-load:not(.away) .pick-lose', '', 1);
    await press(page, '.pick-load:not(.away) .pick-other');
    await page.run(() => { document.querySelector('.pick main')!.scrollTop = 0; });
  } },
  'with-an-assistant': { screen: FILMED, film: async (hand, { page, say, file }) => {
    const catalogue = await openCatalogue(async (name) => new Uint8Array(readFileSync(path.join(CATALOGUE, name))));
    const bench = new Workbench({ file, catalogue, say, mayWrite: true });
    const use = async (tool: string, asked: object) => {
      hand.says = `yobrix › ${tool} ${JSON.stringify(asked)}`;
      await hand.see(1800);
      await bench.use(tool, asked);
      await page.until('.messages p');
      await wait(1800);
      await hand.see(1800);
    };
    await hand.see(900);
    await use('name_places', { places: [{ at: 'case#1', name: 'Léo', colour: 'green', symbol: 'heart' }] });
    await use('swap_cells', { one: 'case#1.1', other: 'case#1.6' });
    hand.says = '';
    await hand.press(await at(page, '.bar.tools .btn', say('do.undo')));
  } },
};

const DRAWINGS: Record<string, Drawing> = {
  'on-a-photo': { script: 'label-photo', asked: ({ photo, groups }, to) => [photo, to, groups] },
  'where-they-go': { script: 'show-parts', asked: (_, to) => [to, '3001', '3023', '3039', '2412b'] },
};

async function draw(name: string, lang: Language): Promise<void> {
  const folder = mkdtempSync(path.join(tmpdir(), 'yobrix-drawing-'));
  try {
    const file = path.join(folder, 'playroom.yobrix.json');
    writeFileSync(file, writeProject(playroom(lang)));
    const { script, asked } = DRAWINGS[name];
    const to = path.join(folderOf(lang), `${name}.webp`);
    execFileSync(process.execPath, [`scripts/${script}.ts`, file, ...asked(await toys(file, folder, sayIn(lang)), to), '--lang', lang, '--catalogue', CATALOGUE]);
    process.stdout.write(`${to}\n`);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

async function take(page: Page, name: string, lang: Language): Promise<void> {
  const { screen, asked = '', sheet, project = (one: Project) => one, act, film } = SCENES[name];
  const folder = mkdtempSync(path.join(tmpdir(), 'yobrix-scene-'));
  const file = path.join(folder, 'playroom.yobrix.json');
  writeFileSync(file, writeProject(project(playroom(lang))));
  const say = sayIn(lang);
  const server = await servePage({ catalogue: CATALOGUE, photos: folder, project: file, command: 'yobrix mcp playroom.yobrix.json', say }, 0);
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('The page is not served');
    const home = `http://localhost:${address.port}/`;
    await page.wear(screen);
    await page.ask('Page.navigate', { url: `${home}icon.svg` });
    await wait(200);
    await page.run((spoken) => localStorage.setItem('yobrix language', spoken), lang);
    await page.ask('Page.navigate', { url: home + asked });
    await page.until(asked ? '.print-room' : '.cell, .to-do');
    const to = path.join(folderOf(lang), `${name}.${film ? 'gif' : 'webp'}`);
    mkdirSync(path.dirname(to), { recursive: true });
    const shown = { page, say, file };
    await act?.(shown);
    if (film) {
      const hand = new Hand(page, [620, 400]);
      try {
        await film(hand, shown);
        hand.save(to);
      } finally {
        hand.leave();
      }
    } else if (sheet) await page.sheet(to, sheet);
    else await page.picture(to);
    process.stdout.write(`${to}\n`);
  } finally {
    server.closeAllConnections();
    server.close();
    rmSync(folder, { recursive: true, force: true });
  }
}

const { values, positionals } = parseArgs({ allowPositionals: true, options: { lang: { type: 'string' } } });
const names = positionals.length ? positionals : [...Object.keys(SCENES), ...Object.keys(DRAWINGS)];
const unknown = names.filter((name) => !(name in SCENES) && !(name in DRAWINGS));
if (unknown.length) throw new Error(`No scene is called ${unknown.join(', ')}: ${Object.keys({ ...SCENES, ...DRAWINGS }).join(', ')}`);
const langs = (['en', 'fr'] as const).filter((lang) => !values.lang || values.lang === lang);
await Promise.all(langs.map((lang) => inChrome(async (page) => {
  for (const name of names) await (name in DRAWINGS ? draw(name, lang) : take(page, name, lang));
  if (page.complaints.length) throw new Error(`The page complained:\n${page.complaints.join('\n')}`);
})));
