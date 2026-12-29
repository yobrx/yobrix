import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Container } from '../../../src/model/containers/containers.ts';
import { overpacked, takenIn } from '../../../src/model/containers/nesting.ts';
import { allGoIn } from '../../../src/model/containers/packing.ts';
import { makePlan } from '../../../src/model/plan/plan.ts';
import { box, item, partsIn, piece, size } from '../plan/plan.kit.ts';

const crate = box('crate', 2, 8, 1, size(200));
/** 100 mm each way from outside: a litre. */
const small: Container = { ...box('small', 9, 0.6, 1, size(90, 90, 92)), packedIn: {} };
const packed = (count: number, unit = 1): Container =>
  ({ ...small, packedIn: Object.fromEntries(Array.from({ length: count }, (_, i) => [i + 1, { container: 'crate', unit }])) });

test('boxes go in another together, or not', () => {
  assert.ok(allGoIn(size(200), Array(8).fill(size(100))));
  assert.ok(!allGoIn(size(200), Array(9).fill(size(100))));
  assert.ok(allGoIn(size(300, 200, 50), [size(200, 100, 50), size(200, 100, 50), size(200, 100, 50)]), 'one of them is turned');
  assert.ok(!allGoIn(size(100), [size(101, 10, 10)]));
  const [large, small] = [Array(6).fill(size(200, 150, 100)), size(150, 100, 86)];
  assert.ok(allGoIn(size(750, 340, 150), [...large, small, small, small]), 'two rows of the large ones, then the small ones across');
  assert.ok(!allGoIn(size(700, 340, 150), [...large, small, small, small]));
});

test('the boxes packed in another take room from the parts, and too many of them are told', () => {
  assert.deepEqual([...takenIn([crate, packed(3)])], [['crate#1', 3]]);
  assert.deepEqual(overpacked([crate, packed(8)]), []);
  assert.deepEqual(overpacked([crate, packed(9, 2)]), [{ container: 'crate', unit: 2 }]);
  const { cells } = makePlan([item('A', piece('a', 1, 6))], { containers: [crate, { ...packed(8), aside: true }], fill: 1, rules: [] });
  assert.deepEqual(cells.map((cell) => [cell.unit, cell.capacity, partsIn(cell)]), [[1, 0, []], [2, 8, ['a']]], 'the crate keeps its number');
});

test('a link that leads nowhere counts for nothing', () => {
  assert.equal(takenIn([packed(2)]).size, 0, 'the crate is gone');
  assert.equal(takenIn([crate, packed(2, 3)]).size, 0, 'there is no third one');
  assert.equal(takenIn([{ ...crate, cells: 2 }, packed(2)]).size, 0, 'it has cells');
  const inner = { ...crate, packedIn: { 1: { container: 'large', unit: 1 } } };
  assert.deepEqual([...takenIn([box('large', 1, 50), inner, packed(2)]).keys()], ['large#1'], 'only one level');
});

test('a bag takes what it holds, and a unit with cells what its top tells', () => {
  const into = { 1: { container: 'crate', unit: 1 } };
  assert.equal(takenIn([crate, { ...box('bag', 1, 3), packedIn: into }]).get('crate#1'), 3);
  assert.equal(takenIn([crate, { ...box('tray', 1, 0.1, 10, size(20, 20, 42)), packedIn: into }]).get('crate#1'), 1);
  assert.equal(takenIn([crate, { ...box('tray', 1, 0.1, 10, size(20, 20, 42)), top: { length: 200, width: 100 }, packedIn: into }]).get('crate#1'), 1);
});
