import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type OwnedSet, partsOfSets } from '../../../src/model/parts/parts.ts';
import { itemsOf, unmeasured } from '../../../src/model/plan/items.ts';
import { smallCatalogue } from '../catalogue/catalogue.kit.ts';

const own = (number: string, more: Partial<OwnedSet> = {}): OwnedSet =>
  ({ number, quantity: 1, isBuilt: false, withSpares: false, ...more });
const catalogue = await smallCatalogue();
const counted = async (...sets: OwnedSet[]) =>
  Object.fromEntries((await partsOfSets(sets, catalogue)).parts.map(({ number, quantity }) => [number, quantity]));

test('the sets add up, a built one only gives its spare parts, and those only when asked', async () => {
  assert.deepEqual(await counted(own('10', { quantity: 2 })), { 3001: 6, 3024: 4, '3626c': 4 });
  assert.deepEqual(await counted(own('10', { withSpares: true })), { 3001: 3, 3024: 3, '3626c': 2 });
  assert.deepEqual(await counted(own('10', { isBuilt: true })), {});
  assert.deepEqual(await counted(own('10', { isBuilt: true, withSpares: true }), own('10')), { 3024: 3, 3001: 3, '3626c': 2 });
});

test('the colours are kept, the order is that of the categories, and an unknown set is told', async () => {
  const { parts, unknown } = await partsOfSets([own('20'), own('404')], catalogue);
  assert.deepEqual(parts.map(({ category }) => category), ['Bricks', 'Minifig Heads', 'Plates', 'Plates', 'Unknown']);
  assert.deepEqual([...parts[2].colours], [[4, 5]]);
  assert.deepEqual(unknown, ['404']);
});

test('what can be sorted is by category or by part, and what has no measure is told apart', async () => {
  const { parts } = await partsOfSets([own('20')], catalogue);
  const byCategory = itemsOf(parts, 'category');
  assert.deepEqual(byCategory.map(({ label, pieces }) => [label, pieces.map(({ base }) => base)]), 
    [['Bricks', ['3001']], ['Minifig Heads', ['3626c']], ['Plates', ['3024', '3024']], ['Unknown', ['lost']]]);
  assert.ok(Math.abs(byCategory[0].litres - 6 * 0.0049152) < 1e-9);
  assert.deepEqual(itemsOf(parts, 'part').filter(({ litres }) => litres).map(({ label }) => label), ['3001 Brick 2 x 4', '3024pr1 Plate 1 x 1, with "1" Print', '3024 Plate 1 x 1']);
  assert.deepEqual(unmeasured(parts).map(({ number }) => number), ['3626c', 'lost']);
  const sheet = { ...parts[1], number: 'sheet', category: 'Stickers' };
  assert.deepEqual([itemsOf([sheet], 'category'), itemsOf([sheet], 'part'), unmeasured([sheet])], [[], [], []]);
});
