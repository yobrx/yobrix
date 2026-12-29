import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fits, hasLeft, lotsOf, putUpTo } from '../../../src/model/plan/lots.ts';
import type { Cell } from '../../../src/model/plan/types.ts';
import { item, piece, size } from './plan.kit.ts';

const cell = (capacity: number): Cell => ({ container: 'c', unit: 1, cell: 1, span: 1, capacity, inside: null, used: 0, items: [] });

test('a piece may be turned to go in, and what is not known limits nothing', () => {
  assert.ok(fits({ size: size(10, 50, 20) }, size(50, 10, 20)));
  assert.ok(fits({ size: size(50.005) }, size(50)), 'a hundredth of a millimetre is not a wall');
  assert.ok(!fits({ size: size(51, 1, 1) }, size(50)));
  assert.ok(fits({ size: null }, size(1)) && fits({ size: size(900) }, null));
});

test('a lot is put by whole pieces, and says what is left', () => {
  const to = cell(1);
  const [lot] = lotsOf([item('A', piece('a', 5, 0.3))], [to]);
  assert.equal(lot.whole, false);
  assert.ok(Math.abs(putUpTo(to, lot, 1) - 0.9) < 1e-9);
  assert.deepEqual([to.items[0].pieces[0].quantity, lot.members[0].left, hasLeft(lot)], [3, 2, true]);
  assert.equal(putUpTo(to, lot, 0.1), 0);
});
