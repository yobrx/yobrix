import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Container } from '../../../src/model/containers/containers.ts';
import type { FamilySettings } from '../../../src/model/families/families.ts';
import { needsOf } from '../../../src/model/families/needs.ts';
import { familiesIn, partitionsToRemove } from '../../../src/model/families/report.ts';
import { makePlan } from '../../../src/model/plan/plan.ts';
import type { Item, Plan } from '../../../src/model/plan/types.ts';
import type { Rule } from '../../../src/model/rules/rules.ts';
import { allOf, box, item, partsIn, piece, place, size, totals } from '../plan/plan.kit.ts';

const families: FamilySettings = { commonFrom: 20, commonUpTo: 5 };
const tray = (count: number, more: Partial<Container> = {}): Container => ({ ...box('tray', count, 0.1, 4, size(50)), removable: true, ...more });
const boxes = (count: number): Container => box('box', count, 1, 1, size(200));
const planOf = (items: Item[], containers: Container[], rules: Rule[] = []): Plan => {
  const plan = makePlan(items, { containers, fill: 1, rules, families });
  assert.deepEqual(allOf(plan), totals(items), 'nothing is lost');
  return plan;
};
/** What each cell that serves holds, under its place. */
const told = ({ cells }: Plan) => Object.fromEntries(cells.filter(({ items }) => items.length)
  .map((cell) => [`${cell.container} ${cell.unit}.${cell.cell}${cell.span > 1 ? `+${cell.span - 1}` : ''}`, partsIn(cell).join(' ')]));

test('a common part has its cell, and the others the box of their family, in the order of the families', () => {
  const items = [
    item('Bricks', piece('3001', 5, 0.01), piece('3005', 40, 0.001)),
    item('Tiles', piece('3069', 3, 0.001)),
    item('Plates', piece('3023', 30, 0.001), piece('3710', 4, 0.002)),
  ];
  assert.deepEqual(told(planOf(items, [boxes(4), tray(1)])), {
    'tray 1.1': '3023', 'tray 1.2': '3005', 'box 1.1': '3710', 'box 2.1': '3069', 'box 3.1': '3001',
  });
});

test('when the cells run out, the smallest parts have them', () => {
  const items = [item('Bricks', piece('large', 25, 0.003), ...['a', 'b', 'c', 'd'].map((name) => piece(name, 20, 0.001)))];
  assert.deepEqual(told(planOf(items, [boxes(1), tray(1)])),
    { 'tray 1.1': 'a', 'tray 1.2': 'b', 'tray 1.3': 'c', 'tray 1.4': 'd', 'box 1.1': 'large' });
});

test('a part that is too much for a cell has two, whose partition is to take out', () => {
  const items = [item('Bricks', piece('many', 150, 0.001), piece('few', 20, 0.001))];
  const containers = [boxes(1), tray(1)];
  const plan = planOf(items, containers);
  assert.deepEqual(told(plan), { 'tray 1.1+1': 'many', 'tray 1.3': 'few' });
  assert.deepEqual(partitionsToRemove(plan.cells, containers).map(({ cell }) => cell), [1]);
  const done = [boxes(1), tray(1, { joined: ['1.1'] })];
  assert.deepEqual(told(planOf(items, done)), told(plan), 'once it is out, nothing moves');
  assert.deepEqual(partitionsToRemove(planOf(items, done).cells, done), []);
  assert.deepEqual(told(planOf(items, [boxes(1), tray(1, { removable: false })])), { 'tray 1.1': 'few', 'tray 1.2': 'many', 'tray 1.3': 'many' });
});

test('the large parts have the bags, and what overflows the reserve', () => {
  const items = [item('Wheels and Tyres', piece('wheel', 5, 0.3)), item('Bricks', piece('brick', 15, 0.1))];
  const plan = planOf(items, [boxes(1), box('bag', 1, 2), box('crate', 1, 9, 1, size(400)), { ...box('old', 1, 9), aside: true }]);
  assert.deepEqual(told(plan), { 'box 1.1': 'brick', 'bag 1.1': 'wheel', 'crate 1.1': 'brick' });
});

test('a family that fills several boxes goes from the shortest parts to the longest', () => {
  const beam = (studs: number, litres: number) => piece(`beam${studs}`, 1, litres, { name: `Brick 1 x ${studs}`, size: size(studs * 8, 8, 9) });
  const items = [item('Bricks', beam(8, 0.5), beam(2, 0.6), beam(4, 0.3), beam(6, 0.4))];
  assert.deepEqual(told(planOf(items, [boxes(5)])), { 'box 1.1': 'beam2 beam4', 'box 2.1': 'beam6 beam8' });
});

test('when boxes are missing each family has one first, then things are mixed, and the lack is told', () => {
  const items = [item('Bricks', piece('brick', 25, 0.1)), item('Tiles', piece('tile', 4, 0.1))];
  const plan = planOf(items, [boxes(3)]);
  assert.deepEqual(told(plan), { 'box 1.1': 'tile brick', 'box 2.1': 'brick', 'box 3.1': 'brick' });
  assert.deepEqual(familiesIn(plan.cells[0], families), ['bricks', 'tiles']);
  const short = planOf(items, [boxes(2)]);
  assert.ok(short.unplaced.every(({ reason }) => reason === 'room'));
  assert.deepEqual(needsOf(items, { containers: [boxes(2)], fill: 1, rules: [], families }), [{ container: 'box', has: 2, takes: 4 }]);
  assert.deepEqual(needsOf(items, { containers: [boxes(2)], fill: 1, rules: [] }), []);
});

test('how many boxes it takes is known at once, even with parts too large for the only case', () => {
  const large = Array.from({ length: 40 }, (_, i) => item(`Large ${i}`, piece(`large-${i}`, 5, 0.5, { size: size(300) })));
  const small = Array.from({ length: 300 }, (_, i) => item(`Small ${i}`, piece(`small-${i}`, 5, 0.01)));
  const start = performance.now();
  const [need] = needsOf([...large, ...small], { containers: [tray(1)], fill: 1, rules: [], families });
  assert.ok(need.takes > 1);
  assert.ok(performance.now() - start < 3000, 'it took twenty seconds when each cell looked for a place for them again');
});

test('the rules come first, and what they leave of a part joins it', () => {
  const items = [item('Bricks', piece('a', 30, 0.01), piece('b', 2, 0.01)), item('Minifig Heads', piece('head', 50, 0.001))];
  const rules = [
    place('a', { parts: ['a'] }, { container: 'tray', units: [1], cells: [3] }),
    { id: 'f', on: true, kind: 'figures', container: 'box', isShared: true },
    { id: 's', on: true, kind: 'small' },
  ] satisfies Rule[];
  const plan = planOf(items, [boxes(2), tray(1)], rules);
  assert.deepEqual(told(plan), { 'tray 1.3+1': 'a', 'box 1.1': 'head', 'box 2.1': 'a b' });
  assert.equal(plan.small, null, 'the smallest cells are for the common parts');
});
