import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canJoin, joinedInside, spanOf } from '../../../src/model/containers/partitions.ts';
import { box, size } from '../plan/plan.kit.ts';

const numbers = Array.from({ length: 22 }, (_, i) => i + 1);
const tray = { ...box('t', 2, 0.2, 22), removable: true };

test('partitions come out by pairs, and never where a wall is', () => {
  const pairs = (one: typeof tray) => numbers.filter((cell) => canJoin(one, 1, cell));
  assert.deepEqual(pairs(tray), [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21]);
  assert.deepEqual(pairs({ ...tray, walls: [3, 6, 9, 12, 15, 18, 20] } as typeof tray), [1, 4, 7, 10, 13, 16, 19, 21]);
  assert.deepEqual(pairs({ ...tray, removable: false }), []);
  assert.ok(!pairs({ ...tray, cellsAside: ['1.2'] } as typeof tray).includes(1), 'a cell put aside joins nothing');
});

test('a third cell joins a pair when it would stay alone before a wall', () => {
  const joined = { ...tray, walls: [3], joined: ['1.1', '1.2', '1.4', '1.5', '2.2'] };
  assert.equal(spanOf(joined, 1, 1), 3);
  assert.equal(spanOf(joined, 1, 4), 2, 'the next cell has a pair of its own');
  assert.equal(spanOf(joined, 2, 2), 1, 'there is no pair for it to join');
  assert.deepEqual(joinedInside(size(5, 4, 3), 3), size(15, 4, 3));
  assert.equal(joinedInside(null, 2), null);
});
