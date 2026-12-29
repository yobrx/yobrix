import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { gunzipSync, gzipSync } from 'node:zlib';
import { run } from '../../src/computer/command-line.ts';
import { sayIn } from '../../src/i18n/words.ts';
import { FILES } from '../model/catalogue/catalogue.kit.ts';
import { zipOf } from './zip.kit.ts';

const folder = mkdtempSync(path.join(tmpdir(), 'yobrix-'));
after(() => rmSync(folder, { recursive: true }));
const [sources, catalogue, project] = ['sources', 'catalogue', 'mine.yobrix.json'].map((name) => path.join(folder, name));

const said = async (...words: string[]) => {
  const lines: string[] = [];
  const code = await run(words, sayIn('en'), (line) => lines.push(line));
  return { code, text: lines.join('\n') };
};

test('the catalogue is made from the files that are there, without the network', async (t) => {
  t.mock.method(globalThis, 'fetch', () => assert.fail('nothing is to be downloaded'));
  mkdirSync(sources);
  for (const [name, text] of Object.entries(FILES)) writeFileSync(path.join(sources, `${name}.csv.gz`), gzipSync(text));
  const brick = '4 16 0 0 0 80 0 0 80 24 40 0 24 40';
  writeFileSync(path.join(sources, 'complete.zip'), zipOf({ 'ldraw/parts/3001.dat': brick, 'ldraw/parts/3024.DAT': brick }));
  const { text } = await said('catalogue', '--from', sources, '--to', catalogue);
  assert.match(text, /3 parts measured out of 4/);
  assert.match(text, /Drawing 2 pictures/);
  assert.match(text, /2 sets, 4 parts/);
  const pictures = JSON.parse(gunzipSync(readFileSync(path.join(catalogue, 'pictures-0.json.gz'))).toString()) as string[];
  assert.deepEqual(pictures.map((one) => Buffer.from(one, 'base64').toString('latin1', 1, 4)), ['PNG', 'PNG']);
});

test('a file that is missing is downloaded, and nothing is left of one that is refused', async (t) => {
  const asked: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    asked.push(url);
    return url.endsWith('colors.csv.gz') ? new Response('no', { status: 503 }) : new Response('some bytes');
  });
  const empty = path.join(folder, 'empty');
  await assert.rejects(said('catalogue', '--from', empty, '--to', catalogue), /colors.csv.gz cannot be downloaded .*HTTP 503/);
  assert.deepEqual(asked.map((url) => path.basename(url)), ['part_categories.csv.gz', 'colors.csv.gz']);
  assert.equal(readFileSync(path.join(empty, 'part_categories.csv.gz'), 'utf8'), 'some bytes');
});

test('a project is written, planned, and tells where a part goes', async () => {
  await said('new', project);
  await assert.rejects(said('new', project), /already there/);
  const mine = JSON.parse(readFileSync(project, 'utf8'));
  mine.sets = [{ number: '20', quantity: 1 }, { number: '404', quantity: 1 }];
  mine.containers = [{ id: 'b', name: 'Box', count: 2, cells: 1, litres: 1 }];
  writeFileSync(project, JSON.stringify(mine));
  const { text } = await said('plan', project, '--catalogue', catalogue);
  assert.match(text, /^20 pieces to sort, 5 different parts/);
  assert.match(text, /Not in the catalogue: 404/);
  assert.match(text, /Box 1\n {2}6 pieces, \d+ % full\n {2}Bricks/);
  assert.match(text, /2 parts have no known size: 5 pieces.*\nNothing like them is in the boxes: 3626c Head, lost lost/);
  assert.match((await said('where', project, '3001', '--catalogue', catalogue)).text, /^3001 Brick 2 x 4: Box 1$/);
  assert.match((await said('where', project, '3626c', '--catalogue', catalogue)).text, /not in this plan/);
  await assert.rejects(said('where', project, 'none', '--catalogue', catalogue), /does not know part none/);
});

test('sorted by family, a plan tells the partitions to take out and the boxes it takes', async () => {
  const mine = JSON.parse(readFileSync(project, 'utf8'));
  mine.families = { commonFrom: 2, commonUpTo: 0 };
  mine.containers.push({ id: 't', name: 'Tray', count: 1, cells: 4, litres: 0.03, removable: true });
  const file = path.join(folder, 'families.yobrix.json');
  writeFileSync(file, JSON.stringify(mine));
  const { text } = await said('plan', file, '--catalogue', catalogue);
  assert.match(text, /To mix nothing: .*1 × Tray \(you have 1\)/);
  assert.match(text, /Partitions to take out, after: Tray, cell 1/);
});

test('the lists go to a spreadsheet', async () => {
  const listed = async (...words: string[]) => (await said('list', project, ...words, '--catalogue', catalogue)).text.split('\n');
  assert.deepEqual((await listed()).slice(0, 2), ['Number,Name,Quantity now,Quantity with the sets that stay built,Where', '3001,Brick 2 x 4,6,6,Box 1']);
  assert.match((await listed('--by', 'set')).join('\n'), /^20,"Two houses, and more",3001,Brick 2 x 4,6,Box 1$/m);
  assert.match((await listed('--by', 'place')).join('\n'), /^Box 1,3001,Brick 2 x 4,6,6$/m);
  await assert.rejects(listed('--by', 'colour'), /no list by colour: number, set, place/);
});

test('a tool of an assistant changes the file from the terminal', async () => {
  const file = path.join(folder, 'done.yobrix.json');
  await said('new', file);
  const { text } = await said('do', file, 'add_sets', '{"numbers":["10"]}', '--catalogue', catalogue);
  assert.equal(JSON.parse(text).after.pieces, 8);
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')).sets.map(({ number }: { number: string }) => number), ['10-1']);
  await assert.rejects(said('do', file, 'add_sets', '10', '--catalogue', catalogue), /in JSON/);
  assert.match((await said('tools')).text, /^add_sets\n {4}Adds sets/m);
});

test('what cannot be done is said in plain words', async () => {
  await assert.rejects(said('plan', project, '--catalogue', folder), /There is no catalogue/);
  await assert.rejects(said('plan', path.join(folder, 'none')), /cannot be read/);
  await assert.rejects(said('plan', 'package.json'), /is not a project of YoBriX/);
  assert.deepEqual([(await said()).code, (await said('sing')).code], [0, 1]);
});
