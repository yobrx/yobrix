import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findParts } from '../../../src/model/parts/find.ts';
import type { PartTotal } from '../../../src/model/parts/parts.ts';

const part = (number: string, name: string, base = number): PartTotal =>
  ({ number, name, base, category: 'Plates', size: null, quantity: 1, colours: new Map() });
const parts = [
  part('3023', 'Plate 1 x 2'), part('3023pr1', 'Plate 1 x 2 with Print', '3023'), part('30236', 'Handle'), part('86996', 'Plate 1 x 1 x 2/3'), part('3034', 'Plate 2 x 8'),
  part('91405', 'Plate 1 x 20 (thin)'),
];
const found = (said: string) => findParts(parts, said).map(({ number }) => number);

test('a number is that of a part and of its variants, or else its beginning', () => {
  assert.deepEqual(found('3023'), ['3023', '3023pr1']);
  assert.deepEqual(found('302'), ['3023', '3023pr1', '30236']);
});

test('the words of a name are found as one types them', () => {
  assert.deepEqual(found('PLATE 1x2'), ['3023', '3023pr1']);
  assert.deepEqual(found('plate 1 x 2 print'), ['3023pr1']);
  assert.deepEqual(found('pla thin'), ['91405']);
  assert.deepEqual([found('late'), found('(')], [[], ['91405']]);
  assert.equal(found(' ').length, parts.length);
});
