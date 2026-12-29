import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rolesOf, unitsUsed } from '../../../src/model/families/roles.ts';
import { box, size } from '../plan/plan.kit.ts';

const settings = { commonFrom: 25, commonUpTo: 2 };
const shelf = [box('crate', 1, 38, 1, size(300)), box('box', 9, 1, 1, size(100)), box('bag', 3, 3), box('tray', 2, 0.2, 20, size(50)), box('case', 2, 0.5, 6)];

test('each container has the role that suits it, unless the person says otherwise', () => {
  assert.deepEqual(rolesOf(shelf, settings), { common: 'tray', boxes: 'box', bulk: 'bag' });
  assert.deepEqual(rolesOf(shelf, { ...settings, common: 'case', boxes: 'crate' }), { common: 'case', boxes: 'crate', bulk: 'bag' });
  assert.deepEqual(rolesOf([box('bag', 3, 3)], settings), { common: undefined, boxes: 'bag', bulk: undefined });
  assert.equal(rolesOf(shelf.map((one) => ({ ...one, aside: one.id === 'box' })), { ...settings, boxes: 'box' }).boxes, 'crate');
});

test('the units put aside do not serve', () => {
  assert.equal(unitsUsed({ ...shelf[1], unitsAside: [2, 3], cellsAside: ['1.1'] }), 7);
  assert.equal(unitsUsed({ ...shelf[1], aside: true }), 0);
});
