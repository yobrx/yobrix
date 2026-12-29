import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findCells } from '../../src/controller/found.ts';
import type { PartTotal } from '../../src/model/parts/parts.ts';
import { makePlan } from '../../src/model/plan/plan.ts';
import { box, item, piece } from '../model/plan/plan.kit.ts';

const plate: PartTotal = { number: '3023', name: 'Plate 1 x 2', base: '3023', category: 'Plates', size: null, quantity: 1, colours: new Map() };

test('a cell is found by what is in it, or by the name it was given', () => {
  const containers = [{ ...box('b', 2, 1), unitNames: { 2: 'Étagère' } }];
  const plan = makePlan([item('Plates', piece('3023', 5, 0.01))], { containers, fill: 1, rules: [] });
  assert.deepEqual([...findCells(plan, [plate], containers, '3023')], ['b#1.1']);
  assert.deepEqual([...findCells(plan, [], containers, 'etag')], ['b#2.1']);
});
