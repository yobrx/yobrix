import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TOOLS_TOLD, useTool } from '../../src/assistant/index.ts';
import { type Project, newProject, writeProject } from '../../src/model/project/project.ts';
import { smallCatalogue } from '../model/catalogue/catalogue.kit.ts';
import { box } from '../model/plan/plan.kit.ts';

const catalogue = await smallCatalogue();
const start: Project = {
  ...newProject('Mine'), sets: [{ number: '10-1', quantity: 1, isBuilt: false, withSpares: true }],
  containers: [box('crate', 2, 1, 1, { length: 300, width: 200, height: 100 }), box('tray', 1, 0.02, 4, { length: 50, width: 40, height: 10 })],
};
const use = (name: string, asked: object = {}, project = start) => useTool(project, catalogue, name, asked);
/** The project after a change, that has to be made. */
async function changed(name: string, asked: object, project = start): Promise<Project> {
  const { project: next } = await use(name, asked, project);
  assert.ok(next, name);
  return next;
}
interface Told {
  cells: { at: string; parts?: { number: string }[] }[];
  parts: { number: string; places: { at: string }[] }[];
  notInTheSets?: object;
}
const told = async (name: string, asked: object, project = start) => (await use(name, asked, project)).told as Told;
const placesOf = async (part: string, project = start) => (await told('find_parts', { words: part }, project)).parts[0].places.map(({ at }) => at);

test('what a tool takes is checked, and what is wrong is said', async () => {
  const refused = (name: string, asked: object, why: RegExp) => assert.rejects(use(name, asked), why);
  await refused('sing', {}, /no tool "sing".*read_project/);
  await refused('add_sets', {}, /lacks "numbers"/);
  await refused('add_sets', { numbers: [] }, /list that is not empty/);
  await refused('add_sets', { numbers: [10] }, /numbers\[0\] has to be a string/);
  await refused('add_sets', { numbers: ['404'] }, /does not know set 404/);
  await refused('change_set', { number: '10', quantity: 1.5 }, /quantity has to be a whole number/);
  await refused('change_box', { box: 'crate', count: 2000 }, /from 0 to 1000/);
  await refused('change_box', { box: 'crate', colour: 'red' }, /no field "colour"/);
  await refused('change_box', { box: 'shelf' }, /no box "shelf".*crate, tray/);
  await refused('name_places', { places: [{ at: 'crate', name: 'A' }] }, /not a place/);
  await refused('name_places', { places: [{ at: 'tray#1.2', colour: 'red' }] }, /for a whole box/);
  await refused('name_places', { places: [{ at: 'tray#1.2', symbol: 'cat' }] }, /one of plate, brick/);
  await refused('pack_boxes', { boxes: ['crate#1'], into: 'tray#1' }, /has cells/);
  await refused('pack_boxes', { boxes: ['crate#1'], into: 'crate#1' }, /cannot go in/);
  await refused('add_rule', { box: 'crate' }, /Say which parts/);
  await refused('add_sets', { numbers: ['10'], onlyTry: 'yes' }, /onlyTry has to be a boolean/);
});

test('boxes are packed in another, and taken out', async () => {
  const inside = await changed('pack_boxes', { boxes: ['tray#1'], into: 'crate#2' });
  assert.deepEqual(inside.containers[1].packedIn, { 1: { container: 'crate', unit: 2 } });
  await assert.rejects(use('pack_boxes', { boxes: ['crate#2'], into: 'crate#1' }, inside), /holds no other/);
  assert.deepEqual((await changed('pack_boxes', { boxes: ['tray#1'], into: '' }, inside)).containers[1].packedIn ?? {}, {});
});

test('a project is read without being changed', async () => {
  const before = writeProject(start);
  const { told: whole, project } = await use('read_project');
  assert.equal(project, null);
  const { sets, plan } = whole as { sets: { name: string }[]; plan: { pieces: number; withoutKnownSize: { pieces: number } } };
  assert.deepEqual([sets[0].name, plan.pieces, plan.withoutKnownSize.pieces], ['House', 8, 2]);
  const { cells } = await told('read_cells', { box: 'crate' });
  assert.deepEqual(cells.flatMap(({ parts }) => parts ?? []).map(({ number }) => number).includes('3001'), true);
  assert.equal((await told('read_cells', { withEmpty: true })).cells.length, 6);
  assert.deepEqual((await told('find_parts', { words: '3024pr1' })).notInTheSets, { number: '3024pr1', name: 'Plate 1 x 1, with "1" Print', category: 'Plates', goesWithThoseLikeIt: { at: 'crate#2.1' } });
  assert.equal(writeProject(start), before);
});

test('what a set would bring is known before it is there', async () => {
  const { sets: [set] } = (await use('read_sets', { numbers: ['20'] })).told as { sets: { name: string; parts: { number: string; places: string[] }[] }[] };
  assert.equal(set.name, 'Two houses, and more');
  assert.deepEqual(set.parts.find(({ number }) => number === '3001')?.places, await placesOf('3001'));
});

test('a change that is only tried says what it would do, and does nothing', async () => {
  const tried = await use('add_sets', { numbers: ['20'], onlyTry: true });
  const made = await use('add_sets', { numbers: ['20'] });
  assert.equal(tried.project, null);
  assert.deepEqual(made.project?.sets.map(({ number }) => number), ['10-1', '20-1']);
  assert.deepEqual({ ...tried.told, changed: true, onlyTried: undefined }, { ...made.told, onlyTried: undefined });
  const { boxesThatReceivePieces: boxes } = tried.told as { boxesThatReceivePieces: { at: string; pieces: number }[] };
  assert.ok(boxes.length && boxes.every(({ at, pieces }) => /^(crate|tray)#\d$/.test(at) && pieces > 0));
  assert.deepEqual((await use('change_set', { number: '10', quantity: 1 })), { told: { changed: false }, project: null });
});

test('boxes are added, changed, named and marked', async () => {
  const added = await changed('add_box', { name: 'Drawer', inside: { length: 100, width: 100, height: 50 } });
  assert.deepEqual(added.containers.at(-1), { id: 'box-1', name: 'Drawer', count: 1, cells: 1, litres: 0.5, inside: { length: 100, width: 100, height: 50 } });
  await assert.rejects(use('add_box', { name: 'Drawer' }), /how large/);
  const larger = await changed('change_box', { box: 'box-1', inside: { length: 100, width: 100, height: 100 }, count: 3 }, added);
  assert.deepEqual([larger.containers[2].litres, larger.containers[2].count], [1, 3]);
  const places = [{ at: 'crate#2', name: 'Bricks', code: 'B', colour: 'red' }, { at: 'tray#1.3', name: 'Tiles' }, { at: 'crate#1.1', name: 'Rest' }];
  const [crate, tray] = (await changed('name_places', { places })).containers;
  assert.deepEqual([crate.unitNames, crate.unitCodes, crate.marks, tray.cellNames], [{ 1: 'Rest', 2: 'Bricks' }, { 2: 'B' }, { 2: { colour: 'red' } }, { 1.3: 'Tiles' }]);
});

test('a rule, a move and a swap send the parts where they were asked', async () => {
  const ruled = await changed('add_rule', { parts: ['3001'], box: 'crate', units: [2], isOnlyThere: true });
  assert.deepEqual(await placesOf('3001', ruled), ['crate#2.1']);
  const off = await changed('switch_rule', { rule: ruled.rules[0].id, isOn: false }, ruled);
  assert.deepEqual(await placesOf('3001', off), await placesOf('3001'));
  const moved = await changed('move_parts', { from: 'crate#2.1', to: 'crate#1.1', parts: ['3001'] }, ruled);
  assert.deepEqual(await placesOf('3001', moved), ['crate#1.1']);
  await assert.rejects(use('move_parts', { from: 'crate#2.1', to: 'tray#1.1', parts: ['3001'] }, { ...ruled, containers: [start.containers[0], box('tray', 1, 0.02, 4, { length: 5, width: 5, height: 5 })] }), /too large/);
  const swapped = await changed('swap_cells', { one: 'crate#1.1', other: 'crate#2.1' }, moved);
  assert.deepEqual(await placesOf('3001', swapped), ['crate#2.1']);
  const away = await changed('mark_put_away', { cells: ['crate#2'], isDone: true }, swapped);
  assert.deepEqual(away.held?.filter(({ isDone }) => isDone).map(({ unit }) => unit), [2]);
  assert.equal((await changed('plan_anew', {}, swapped)).held, undefined);
});

test('the sorting is by family or not, as one says', async () => {
  const sorted = await changed('change_sorting', { byFamily: true, commonFrom: 5, fillAtMost: 0.5 });
  assert.deepEqual([sorted.families, sorted.fill], [{ commonFrom: 5, commonUpTo: 2 }, 0.5]);
  assert.equal((await changed('change_sorting', { byFamily: false }, sorted)).families, undefined);
  await assert.rejects(use('change_sorting', { commonFrom: 5 }), /byFamily/);
});

test('a set is collected box after box, whether one has it or not', async () => {
  const { told: list, project } = await use('collect_set', { number: '20' });
  interface Taken { number: string; quantity: number; tooFew?: number }
  const { boxes, pieces } = list as { pieces: number; boxes: { parts: Taken[] }[] };
  assert.equal(project, null);
  assert.equal(boxes.flatMap(({ parts }) => parts).reduce((sum, { quantity }) => sum + quantity, 0), pieces);
  const brick = boxes.flatMap(({ parts }) => parts).find(({ number }) => number === '3001');
  assert.deepEqual([brick?.quantity, brick?.tooFew], [6, 3]);
  await assert.rejects(use('collect_set', { number: '404' }), /does not know set 404/);
});

test('each tool is told, and only those that change can be tried', () => {
  for (const { name, about, changes, takes } of TOOLS_TOLD) {
    assert.match(about, /^[A-Z`].*\.$/s, name);
    assert.equal('onlyTry' in (takes as { properties: object }).properties, changes, name);
  }
});

test('the boxes are named after what is in them, in the language of the person', async () => {
  const named = await changed('name_after_content', { language: 'fr' }, { ...start, containers: [{ ...start.containers[0], unitNames: { 2: 'Mine' } }] });
  const { unitNames, autoNames } = named.containers[0];
  assert.equal(unitNames?.[2], 'Mine');
  assert.deepEqual(autoNames, { 1: unitNames?.[1] });
  await assert.rejects(use('name_after_content', { language: 'de' }), /one of en, fr/);
});

test('the mode is told and chosen, and an empty project for parents starts with the usual parts', async () => {
  assert.equal((await use('read_project')).told['mode' as never], null);
  const parents = await changed('choose_mode', { mode: 'parents' });
  assert.deepEqual(parents, { ...start, mode: 'parents' });
  const blank = await changed('choose_mode', { mode: 'parents' }, newProject('New'));
  assert.deepEqual([blank.mode, blank.withUsual, !!blank.families], ['parents', true, true]);
  assert.equal((await changed('change_sorting', { withUsualParts: false }, blank)).withUsual, undefined);
  await assert.rejects(use('choose_mode', { mode: 'robots' }), /one of kids, parents, collector/);
});

test('for children, the box of each colour is told, a star is won, and nothing of it is done in another mode', async () => {
  await assert.rejects(use('win_star', { colour: 'red' }), /mode kids/);
  const kids = await changed('choose_mode', { mode: 'kids' });
  const read = async (project: typeof kids) => (await use('read_project', {}, project)).told['kids' as never] as
    { boxOfEachColour: { at: string; colours: string[] }[]; stars: { won: number }; nextChallenge: { colour: string; pieces: number } };
  const { boxOfEachColour, nextChallenge } = await read(kids);
  assert.deepEqual([boxOfEachColour.flatMap(({ colours }) => colours).length, nextChallenge.colour, nextChallenge.pieces], [12, 'red', 5]);
  const starred = await changed('win_star', { colour: 'red' }, kids);
  assert.deepEqual([(await read(starred)).stars.won, (await read(starred)).nextChallenge.colour], [1, 'orange']);
  const placed = await changed('place_colour', { colour: 'red', at: 'tray#1' }, starred);
  assert.ok((await read(placed)).boxOfEachColour.find(({ at }) => at === 'tray#1')?.colours.includes('red'));
  await assert.rejects(use('place_colour', { colour: 'teal', at: 'crate#1' }, kids), /one of red/);
});
