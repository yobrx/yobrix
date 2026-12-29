import assert from 'node:assert/strict';
import { test } from 'node:test';
import { familyOf, footprintOf, groupOf, studsOf } from '../../../src/model/families/families.ts';
import { size } from '../plan/plan.kit.ts';

test('a category has its family, a wide plate is a large one, and a person may move a category', () => {
  assert.equal(familyOf('Plates', size(64, 16, 3)), 'plates');
  assert.equal(familyOf('Plates', size(32, 64, 3)), 'large-plates');
  assert.equal(familyOf('Plates', null), 'plates');
  assert.equal(familyOf('Minifig Heads', null), 'figures');
  for (const unknown of ['Something new', 'constructor']) assert.equal(familyOf(unknown, null), 'misc');
  assert.equal(familyOf('Rock', null, { Rock: 'bricks' }), 'bricks');
});

test('the length of a part is that of its name, else of its measures', () => {
  assert.equal(studsOf({ name: 'Brick 2 x 4', size: size(8) }), 4);
  assert.equal(studsOf({ name: 'Bracket 1 x 2 - 2 x 2', size: null }), 2);
  assert.equal(studsOf({ name: 'Slope 45° 2 x 1 x 1/3', size: null }), 2);
  assert.equal(studsOf({ name: 'Beam', size: size(8, 39, 8) }), 5);
  assert.equal(studsOf({ name: 'Beam', size: null }), 0);
  assert.deepEqual([footprintOf({ size: size(32, 16, 9) }), footprintOf({ size: null })], [[2, 4], [0, 0]]);
});

test('narrow plates and brackets come before the rest of their family', () => {
  assert.deepEqual([size(32, 8, 3), size(32, 16, 3)].map((one) => groupOf('Plates', { name: '', size: one })), [0, 1]);
  assert.deepEqual(['Bracket 1 x 2', 'Plate 1 x 2 with Clip'].map((name) => groupOf('Plates Special', { name, size: null })), [0, 1]);
});
