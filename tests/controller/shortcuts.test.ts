import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keysOf, keysTold } from '../../src/controller/shortcuts.ts';

const press = (key: string, more: object = {}) => ({ key, metaKey: false, ctrlKey: false, shiftKey: false, ...more });

test('the keys are those of the computer', () => {
  assert.deepEqual([keysOf(press('z', { metaKey: true }), true), keysOf(press('Z', { ctrlKey: true, shiftKey: true }), false)], ['mod+z', 'mod+shift+z']);
  // On a keyboard where "/" takes the shift key, it is still "/".
  assert.deepEqual([keysOf(press('/', { shiftKey: true }), true), keysOf(press('z', { ctrlKey: true }), true)], ['/', 'z']);
  assert.deepEqual([keysTold('mod+shift+z', true), keysTold('mod+shift+z', false), keysTold('/', true)], ['⇧⌘Z', 'Ctrl+Shift+Z', '/']);
});
