import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changed, historyOf, redone, undone } from '../../src/controller/history.ts';

test('one goes back and forth, and a new change forgets what was undone', () => {
  const three = changed(changed(historyOf(1), 2), 3);
  assert.deepEqual([undone(three).now, undone(undone(three)).now, redone(undone(three)).now], [2, 1, 3]);
  assert.equal(undone(undone(undone(three))).now, 1);
  const other = changed(undone(three), 4);
  assert.deepEqual([other.past, other.now, other.future], [[1, 2], 4, []]);
  assert.equal(changed(three, 3), three);
});

test('what is typed under one name is one step, until something else is done', () => {
  const typed = ['a', 'ab', 'abc'].reduce((history, text) => changed(history, text, 'name'), historyOf(''));
  assert.deepEqual(typed.past, ['']);
  assert.deepEqual(changed(typed, 'x', 'other').past, ['', 'abc']);
  assert.deepEqual(changed(undone(typed), 'b', 'name').past, ['']);
});

test('only the last steps are kept', () => {
  let history = historyOf(0);
  for (let i = 1; i <= 250; i++) history = changed(history, i);
  assert.deepEqual([history.past.length, history.past.at(-1)], [100, 249]);
});
