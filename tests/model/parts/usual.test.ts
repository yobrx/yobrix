import assert from 'node:assert/strict';
import { test } from 'node:test';
import { usualIn, usualParts } from '../../../src/model/parts/usual.ts';
import type { CatalogueFile } from '../../../src/model/catalogue/types.ts';

const file: CatalogueFile = {
  format: 2, categories: ['Plates', 'Stickers'], colours: [],
  parts: {
    number: ['plate', 'plate-printed', 'long', 'sheet'], name: ['Plate', 'Plate with print', 'Long plate', 'Sheet'], category: [0, 0, 0, 1],
    base: [0, 0, 2, 3], size: [[10, 10, 10], [10, 10, 10], [100, 100, 100], null], picture: [null, null, null, null],
  },
  sets: { number: ['new', 'old', 'tiny'], name: ['', '', ''], year: [2020, 1990, 2020] },
};
const shard = { new: [0, 1, 60, 9, 1, 1, 20, 0, 2, 1, 20, 0, 3, 0, 1, 0], old: [2, 1, 500, 0], tiny: [2, 1, 3, 0] };

test('the usual parts are counted in the sets of today, a part with its versions, without the stickers', () => {
  assert.deepEqual(usualIn(file, [shard]), [0, 800_000, 2, 200_000]);
});

test('there are as many as the room takes, and one of each kind that has its place', () => {
  const at = (place: number) => ({
    number: file.parts.number[place], name: '', category: 'Plates', base: '',
    size: { length: file.parts.size[place]![0], width: file.parts.size[place]![1], height: file.parts.size[place]![2] },
  });
  const count = (litres: number) => usualParts([0, 800_000, 2, 200_000], at, litres).map(({ number, quantity }) => [number, quantity]);
  // The long one takes a litre: it is only counted when that is not most of the room.
  assert.deepEqual(count(1), [['plate', 1000]]);
  assert.deepEqual(count(10), [['plate', 36], ['long', 9]]);
  assert.deepEqual(count(0), []);
});
