import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spotsIn } from '../../../src/model/containers/layout.ts';

test('a layout gives its place to each cell, with holes', () => {
  assert.deepEqual(spotsIn('2 / 1 . 1', 4), [{ row: 1, column: 1 }, { row: 1, column: 2 }, { row: 2, column: 1 }, { row: 2, column: 3 }]);
  assert.equal(spotsIn('6 / 6 / 6 / 2 . . 2', 22)?.at(-1)?.column, 6);
});

test('a layout that does not say it for these cells says nothing', () => {
  for (const text of ['', '6', 'two', '41', `${'1/'.repeat(41)}1`]) assert.equal(spotsIn(text, 4), null, text);
});
