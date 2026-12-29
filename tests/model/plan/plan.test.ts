import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Container } from '../../../src/model/containers/containers.ts';
import { makePlan } from '../../../src/model/plan/plan.ts';
import type { Item } from '../../../src/model/plan/types.ts';
import type { Rule } from '../../../src/model/rules/rules.ts';
import { allOf, box, containersOf, item, labels, many, partsIn, piece, place, size, totals } from './plan.kit.ts';

const plan = (items: Item[], containers: Container[], rules: Rule[] = [], fill = 1) => makePlan(items, { containers, rules, fill });
const near = (a: number, b: number, by = 1e-6) => assert.ok(Math.abs(a - b) <= by, `${a} is not near ${b}`);
const SMALL: Rule = { id: 'small', on: true, kind: 'small' };
const FIGURES: Rule = { id: 'figures', on: true, kind: 'figures', container: null };

test('every cell serves, filled to about the same share', () => {
  const items = [many('A', 'a', 60, 1, 0.1), many('B', 'b', 60, 1, 0.1), many('C', 'c', 40, 1, 0.1)];
  const made = plan(items, [box('c', 4, 10)]);
  for (const { used } of made.cells) near(used, 4, 0.11);
  assert.deepEqual(made.unplaced, []);
  assert.deepEqual(allOf(made), totals(items));
});

test('the large items go to the large boxes, and an item stays in cells that follow each other', () => {
  const sizes = plan([item('Little', piece('p', 2, 0.1)), item('Large', piece('g', 20, 0.1))], [box('small', 1, 1), box('large', 1, 10)]);
  assert.deepEqual(sizes.cells.map((cell) => [cell.container, labels(cell)]), [['small', ['Little']], ['large', ['Large']]]);
  const together = plan([many('A', 'a', 60, 1, 0.1), many('B', 'b', 20, 1, 0.1)], [box('c', 4, 10)]).cells.map(labels);
  assert.deepEqual([together[0], together[3]], [['A'], ['B']]);
});

test('the share to fill counts, and what is missing is told in boxes to buy', () => {
  const made = plan([item('X', piece('x', 140, 0.1))], [box('g', 2, 10)], [], 0.5);
  assert.equal(made.capacity, 10);
  near(made.unplacedLitres, 4);
  assert.equal(made.unplaced[0].reason, 'room');
  assert.deepEqual(made.toBuy, [{ container: 'g', count: 1 }]);
  assert.deepEqual(made.split.map(({ base, forced }) => [base, forced]), [['x', true]]);
});

test('a part and its printed versions are in one cell, even from two categories', () => {
  const print = piece('3024pr1', 5, 0.01, { base: '3024' });
  const made = plan([item('Plates', piece('3024', 5, 0.01), ...many('', 'p', 9, 5, 0.01).pieces), item('Prints', print)], [box('c', 6, 0.2)]);
  const holding = made.cells.filter((cell) => partsIn(cell).some((part) => part.startsWith('3024')));
  assert.deepEqual(holding.map((cell) => partsIn(cell).filter((part) => part.startsWith('3024')).sort()), [['3024', '3024pr1']]);
});

test('a part never goes where it does not fit, whatever the room', () => {
  const long = piece('long', 1, 0.01, { size: size(120, 8, 8) });
  const made = plan([item('A', long, ...many('', 'a', 20, 2, 0.01, size(8)).pieces)], [box('tiny', 4, 1, 1, size(50)), box('wide', 1, 1, 1, size(200))]);
  assert.deepEqual(containersOf(made, 'long'), ['wide']);
  const nowhere = plan([item('A', long)], [box('tiny', 4, 1, 1, size(50))]);
  assert.equal(nowhere.unplaced[0].reason, 'size');
  assert.deepEqual(nowhere.toBuy, []);
});

test('what is put aside receives nothing, and the others keep their numbers', () => {
  const items = [many('A', 'a', 40, 1, 0.1)];
  const boxes = [{ ...box('c', 3, 1, 2), unitsAside: [2], cellsAside: ['3.1'] }, { ...box('d', 5, 9), aside: true }];
  const made = plan(items, boxes);
  assert.deepEqual(made.cells.map(({ container, unit, cell }) => `${container} ${unit}.${cell}`), ['c 1.1', 'c 1.2', 'c 3.2']);
  assert.deepEqual(made.containers.map(({ container }) => container), ['c']);
  assert.deepEqual(allOf(made), totals(items));
});

test('without any container, everything is left', () => {
  const made = plan([item('A', piece('a', 1, 1))], [], [FIGURES, SMALL]);
  assert.deepEqual([made.cells, made.unplacedLitres, made.toBuy], [[], 1, []]);
});

test('the figures are together in the smallest box that holds them with some room, and alone', () => {
  const figures = [many('Minifig Heads', 'h', 10, 1, 0.05), many('Minidoll Legs', 'l', 10, 1, 0.05)];
  const boxes = [box('just', 1, 1.1), box('good', 1, 1.5), box('huge', 1, 20)];
  const made = plan([...figures, many('Bricks', 'b', 50, 2, 0.1)], boxes, [FIGURES]);
  assert.deepEqual([made.figures?.container, made.figures?.overflow], ['good', 0]);
  assert.deepEqual(containersOf(made, 'h'), ['good']);
  assert.ok(!containersOf(made, 'b').includes('good'));
  const asked = plan(figures, boxes, [{ ...FIGURES, container: 'huge' }]);
  assert.equal(asked.figures?.container, 'huge');
});

test('the smallest parts of every category go to the smallest cells', () => {
  const items = ['A', 'B'].map((label) => item(label, piece(`tiny-${label}`, 10, 0.001), piece(`big-${label}`, 20, 0.05)));
  const made = plan(items, [box('cells', 1, 0.05, 4), box('box', 1, 3)], [SMALL]);
  assert.deepEqual([containersOf(made, 'tiny'), containersOf(made, 'big')], [['cells'], ['box']]);
  assert.equal(made.small?.pieces, 20);
  assert.equal(plan(items, [box('box', 2, 3)], [SMALL]).small, null, 'all the cells are alike');
});

test('a rule puts its parts there, and the rest goes elsewhere when it is full', () => {
  const items = [many('X', 'x', 3, 100, 0.01)];
  const boxes = [box('a', 3, 1), box('b', 1, 1)];
  const made = plan(items, boxes, [place('r', { categories: ['x'] }, { container: 'b' })]);
  assert.deepEqual([containersOf(made, 'x'), made.unplaced, allOf(made)], [['a', 'b'], [], totals(items)]);
  const only = plan(items, boxes, [place('r', { categories: ['X'] }, { container: 'b' }, { only: true })]);
  assert.deepEqual([containersOf(only, 'x'), only.overflows, only.toBuy], [['b'], [{ rule: 'r', pieces: 200 }], []]);
  assert.ok(only.unplaced.every(({ reason }) => reason === 'rule'));
  assert.deepEqual(allOf(only), totals(items));
});

test('a rule may keep its place for itself, the first one wins, and one that is off does nothing', () => {
  const items = [many('X', 'x', 2, 2, 0.002), many('Y', 'y', 8, 5, 0.002)];
  const boxes = [box('a', 3, 1), box('b', 3, 1)];
  const to = (id: string, container: string, more = {}) => place(id, { categories: ['X'] }, { container }, more);
  assert.deepEqual(containersOf(plan(items, boxes, [to('r', 'b', { reserve: true })]), 'y'), ['a']);
  assert.deepEqual(containersOf(plan(items, boxes, [to('1', 'b'), to('2', 'a')]), 'x'), ['b']);
  assert.deepEqual(plan(items, boxes, [to('r', 'b', { on: false })]), plan(items, boxes));
});

test('a rule that names a unit and its cells keeps their numbers', () => {
  const rule = place('r', { categories: ['X'] }, { container: 'p', units: [2], cells: [3, 4] }, { only: true });
  const made = plan([many('X', 'x', 3, 2, 0.002)], [box('p', 2, 0.5, 6)], [rule]);
  assert.deepEqual(made.cells.filter(({ items }) => items.length).map(({ unit, cell }) => `${unit}.${cell}`), ['2.3', '2.4']);
});

test('the parts that were given are left as they were', () => {
  const items = [many('X', 'x', 5, 5, 0.1), many('Minifig', 'm', 3, 1, 0.1)];
  const before = structuredClone(items);
  plan(items, [box('a', 2, 1), box('b', 4, 0.2)], [FIGURES, SMALL, place('r', { word: 'x1' }, { container: 'a' })]);
  assert.deepEqual(items, before);
});
