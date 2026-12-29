import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findCells, findParts } from '../../src/controller/found.ts';
import type { PartTotal } from '../../src/model/parts/parts.ts';
import { makePlan } from '../../src/model/plan/plan.ts';
import { box, item, piece } from '../model/plan/plan.kit.ts';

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

test('a cell is found by what is in it, or by the name it was given', () => {
  const containers = [{ ...box('b', 2, 1), unitNames: { 2: 'Étagère' } }];
  const plan = makePlan([item('Plates', piece('3023', 5, 0.01))], { containers, fill: 1, rules: [] });
  assert.deepEqual([...findCells(plan, findParts(parts, '3023'), containers, '3023')], ['b#1.1']);
  assert.deepEqual([...findCells(plan, [], containers, 'etag')], ['b#2.1']);
});
