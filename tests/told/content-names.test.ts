import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sayIn } from '../../src/i18n/words.ts';
import type { Container } from '../../src/model/containers/containers.ts';
import { makePlan } from '../../src/model/plan/plan.ts';
import type { Cell, Item, Plan } from '../../src/model/plan/types.ts';
import { swapped } from '../../src/model/project/moves.ts';
import { type Project, newProject, readProject, writeProject } from '../../src/model/project/project.ts';
import { namedAfterContent, namesToGive } from '../../src/told/content-names.ts';
import { partName } from '../../src/told/part-name.ts';
import { box, item, piece, place } from '../model/plan/plan.kit.ts';

const [en, fr] = [sayIn('en'), sayIn('fr')];
const homeWith = (...containers: Container[]): Project => ({ ...newProject('Home'), containers });
const part = (name: string, litres = 1, part = name) => piece(part, 1, litres, { name });
const cell = (container: string, unit: number, number: number, ...items: Item[]): Cell =>
  ({ container, unit, cell: number, span: 1, capacity: 10, inside: null, used: 1, items });
const planOf = (project: Project, ...cells: Cell[]): Plan => ({ ...makePlan([], project), cells });
/** The names of the boxes, each with what is given. */
function boxesNamed(contents: Item[][], say = en, container: Partial<Container> = {}): Record<string, string> | undefined {
  const project = homeWith({ ...box('crate', contents.length, 1), ...container });
  return namedAfterContent(project, planOf(project, ...contents.map((items, i) => cell('crate', i + 1, 1, ...items))), say).containers[0].unitNames;
}

test('a part has a short name', () => {
  for (const [name, english, french] of [
    ['Plate 1 x 2', 'Plate 1×2', 'Plaque 1×2'],
    ['Tile 1 x 2 with Groove', 'Tile 1×2', 'Tuile 1×2'],
    ['Brick Sloped 45° 2 x 1 with 2/3 Cutout [New Version]', 'Slope 2×1', 'Pente 2×1'],
    ['Brick Sloped 30° 1 x 1 x 2/3 (Cheese Slope)', 'Slope 1×1', 'Pente 1×1'],
    ['Plate Special 1 x 2 with 1 Stud with Groove and Inside Stud Holder (Jumper)', 'Plate 1×2 centre stud', 'Plaque 1×2 tenon au milieu'],
    ['Bracket 1 x 2 - 2 x 2 Inverted', 'Bracket 1×2 inverted', 'Équerre 1×2 à l’envers'],
    ['Plate 2 x 2 Corner', 'Plate 2×2 corner', 'Plaque 2×2 coin'],
    ['Brick Wedged, Sloped 45° 2 x 2 Corner', 'Pointed brick 2×2 corner', 'Brique en pointe 2×2 coin'],
    ['Technic Pin with Friction Ridges [x]', 'Technic pin', 'Pin Technic'],
    ['Technic Axle 2 Notched [x]', 'Technic Axle 2 Notched', 'Technic Axle 2 Notched'],
  ]) assert.deepEqual([partName(name, en), partName(name, fr)], [english, french]);
});

test('a box says its family, or the only group of it, and whether the rest counts', () => {
  const slopes = item('Bricks Sloped', part('Brick Sloped 45° 2 x 1', 10));
  assert.deepEqual(boxesNamed([[slopes, item('Tiles', part('Tile 1 x 2', 0.5))]]), { 1: 'Slopes' });
  assert.deepEqual(boxesNamed([[slopes, item('Tiles', part('Tile 1 x 2', 4))]]), { 1: 'Slopes + more' });
  assert.deepEqual(boxesNamed([[slopes, item('Tiles', part('Tile 1 x 2', 4))]], fr), { 1: 'Pentes + divers' });
  assert.deepEqual(boxesNamed([[item('Plants & Trees', part('Leaf'))]]), { 1: 'Plants' });
  assert.deepEqual(boxesNamed([[item('Transportation - Land', part('Vehicle Track, Train Curve', 9), part('Cart'))]]), { 1: 'Tracks' });
});

test('a part whose size is not known does not name a box where there are others', () => {
  const guest = item('Tiles', piece('t', 5, 0));
  const slopes = item('Bricks Sloped', part('Brick Sloped 45° 2 x 1'), piece('s', 5, 0));
  assert.deepEqual(boxesNamed([[slopes, guest], [guest]]), { 1: 'Slopes', 2: 'Tiles' });
});

test('boxes of one name are told apart by length, else by size, else by number', () => {
  const bricks = (...names: string[]) => [item('Bricks', ...names.map((name) => part(name)))];
  assert.deepEqual(boxesNamed([bricks('Brick 2 x 8'), bricks('Brick 2 x 2', 'Brick 1 x 1'), bricks('Brick 2 x 6'), bricks('Brick 2 x 3', 'Brick 2 x 4')]),
    { 1: 'Bricks, 8 studs long or more', 2: 'Bricks, up to 2 studs long', 3: 'Bricks, 6 studs long', 4: 'Bricks, 3 to 4 studs long' });
  assert.deepEqual(boxesNamed([bricks('Brick 1 x 4'), bricks('Brick 2 x 4', 'Brick 2 x 3')], fr), { 1: 'Briques 1×4', 2: 'Briques 2×3, 2×4' });
  const many = bricks('Brick 1 x 1', 'Brick 1 x 2', 'Brick 1 x 3', 'Brick 1 x 4');
  assert.deepEqual(boxesNamed([many, many]), { 1: 'Bricks, 1 to 4 studs long', 2: 'Bricks, 1 to 4 studs long 2' });
  const wheels = (name: string) => [item('Wheels and Tyres', piece(name, 1, 1, { size: { length: 80, width: 80, height: 8 } }))];
  assert.deepEqual(boxesNamed([wheels('Wheel'), wheels('Tyre')]), { 1: 'Wheels', 2: 'Wheels 2' });
  const figures = [item('Minifigs', part('Head'))];
  assert.deepEqual(boxesNamed([figures, figures, figures], en, { unitNames: { 3: 'Figures' } }), { 1: 'Figures 2', 2: 'Figures 3', 3: 'Figures' });
});

const tray: Container = {
  ...box('tray', 2, 1, 5), unitCodes: { 1: 'A' }, unitNames: { 1: 'A' }, unitsAside: [2],
  cellCodes: { 1.1: 'A1', 1.2: 'A2' }, cellNames: { 1.1: 'A1', 1.2: 'A2 · Mine', 2.1: 'Old' }, autoNames: { 2.1: 'Old' },
};
const plates = (...names: string[]) => item('Plates', ...names.map((name) => part(name)));

test('the cells say their part, and what a person wrote stays', () => {
  const project = homeWith(tray);
  const plan = planOf(project, cell('tray', 1, 1, plates('Plate 1 x 2')), cell('tray', 1, 2, plates('Plate 1 x 3')),
    cell('tray', 1, 3, item('Tiles', part('Tile 1 x 2', 1, '3069'))), cell('tray', 1, 4, item('Tiles', part('Tile 1 x 2 [Old]', 1, '3070'))),
    cell('tray', 1, 5, plates('Plate 1 x 1', 'Plate 1 x 4', 'Plate 1 x 6')));
  assert.equal(namesToGive(project, plan, en), 5);
  const named = namedAfterContent(project, plan, en);
  const [{ unitNames, cellNames, unitCodes, cellCodes }] = named.containers;
  assert.deepEqual(unitNames, { 1: 'A · Plates, tiles' });
  assert.deepEqual(cellNames, { 1.1: 'A1 · Plate 1×2', 1.2: 'A2 · Mine', 1.3: 'Tile 1×2 3069', 1.4: 'Tile 1×2 3070', 1.5: 'Plates 1 stud wide', 2.1: 'Old' });
  assert.deepEqual([unitCodes, cellCodes], [tray.unitCodes, tray.cellCodes]);

  const read = readProject(writeProject(named));
  assert.deepEqual(read, named);
  assert.equal(namesToGive(read, plan, en), 0);
  assert.equal(namedAfterContent(read, plan, en), read);
});

test('a name given here follows what is inside, until a person changes it', () => {
  const project = homeWith(box('crate', 2, 1));
  const [slopes, tiles] = [item('Bricks Sloped', part('Slope')), item('Tiles', part('Tile'))];
  const named = namedAfterContent(project, planOf(project, cell('crate', 1, 1, slopes), cell('crate', 2, 1, tiles)), en);
  assert.deepEqual(named.containers[0].unitNames, { 1: 'Slopes', 2: 'Tiles' });
  const typed = { ...named, containers: [{ ...named.containers[0], unitNames: { 1: 'My slopes', 2: 'Tiles' } }] };
  assert.deepEqual(namedAfterContent(typed, planOf(typed), en).containers[0].unitNames, { 1: 'My slopes' });
  assert.deepEqual(namedAfterContent(named, planOf(named, cell('crate', 1, 1, tiles)), fr).containers[0].unitNames, { 1: 'Tuiles' });
});

test('names do not change the plan, and go with what is exchanged', () => {
  const items = [item('Bricks Sloped', piece('s', 5, 0.1)), item('Tiles', piece('t', 5, 0.1))];
  const project: Project = {
    ...homeWith(box('crate', 2, 1)), rules: [place('r1', { parts: ['s'] }, { container: 'crate', units: [1] }), place('r2', { parts: ['t'] }, { container: 'crate', units: [2] })],
  };
  const plan = makePlan(items, project);
  const named = namedAfterContent(project, plan, en);
  assert.deepEqual(makePlan(items, named), plan);
  const at = (unit: number) => ({ container: 'crate', unit, cell: 1 });
  const moved = swapped(named, plan, at(1), at(2));
  assert.ok('project' in moved);
  assert.deepEqual(moved.project.containers[0].unitNames, { 1: 'Tiles', 2: 'Slopes' });
  assert.equal(namesToGive(moved.project, makePlan(items, moved.project), en), 0);
});
