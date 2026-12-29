import assert from 'node:assert/strict';
import { test } from 'node:test';
import { heldOf } from '../../../src/model/plan/held.ts';
import { makePlan } from '../../../src/model/plan/plan.ts';
import { allOf, box, item, many, partsIn, piece, size, totals } from './plan.kit.ts';

const items = [many('Plates', 'p', 6, 10, 0.01), many('Bricks', 'b', 8, 10, 0.02), many('Tiles', 't', 3, 5, 0.01)];
const settings = { containers: [box('case', 2, 0.3, 4), box('crate', 3, 2)], fill: 0.75, rules: [] };
const contents = (plan: ReturnType<typeof makePlan>) =>
  plan.cells.filter((cell) => cell.items.length).map((cell) => [cell.container, cell.unit, cell.cell, totals(cell.items)]);

test('a plan that is kept is the same plan', () => {
  const plan = makePlan(items, settings);
  assert.deepEqual(contents(makePlan(items, { ...settings, held: heldOf(plan) })), contents(plan));
});

test('a new part finds a place, and nothing else moves', () => {
  const plan = makePlan(items, settings);
  const more = [...items, many('Slopes', 's', 4, 10, 0.01)];
  const after = makePlan(more, { ...settings, held: heldOf(plan) });
  for (const [container, unit, cell, parts] of contents(plan)) {
    const now = after.cells.find((one) => one.container === container && one.unit === unit && one.cell === cell);
    assert.ok(now);
    const there = totals(now.items);
    for (const [part, count] of Object.entries(parts)) assert.equal(there[part], count);
  }
  assert.deepEqual(allOf(after), totals(more));
});

test('more of a part joins it, and what one no longer has is not made up', () => {
  const held = [{ container: 'crate', unit: 2, cell: 1, span: 1, parts: { a: 10, gone: 5 } }];
  const plan = makePlan([item('A', piece('a', 14, 0.01))], { ...settings, held });
  const [cell] = plan.cells.filter((one) => one.items.length);
  assert.deepEqual([cell.unit, totals(cell.items)], [2, { a: 14 }]);
  const fewer = makePlan([item('A', piece('a', 4, 0.01))], { ...settings, held });
  assert.deepEqual(allOf(fewer), { a: 4 });
});

test('cells that are one stay so, unless one of them is gone', () => {
  const held = [{ container: 'case', unit: 1, cell: 3, span: 2, parts: { a: 1 } }];
  const spans = (cells: number) => makePlan([item('A', piece('a', 1, 0.01, { size: size(8) }))], {
    containers: [box('case', 1, 0.3, cells)], fill: 1, rules: [], held,
  }).cells.map((cell) => [cell.cell, cell.span, partsIn(cell).join()]);
  assert.deepEqual(spans(4), [[1, 1, ''], [2, 1, ''], [3, 2, 'a']]);
  assert.deepEqual(spans(3).map(([, span]) => span), [1, 1, 1]);
});
