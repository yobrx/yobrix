import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findCells, foundOf } from '../../src/controller/found.ts';
import type { PartTotal } from '../../src/model/parts/parts.ts';
import { makePlan } from '../../src/model/plan/plan.ts';
import { newProject } from '../../src/model/project/project.ts';
import { smallCatalogue } from '../model/catalogue/catalogue.kit.ts';
import { box, item, piece } from '../model/plan/plan.kit.ts';

const plate: PartTotal = { number: '3023', name: 'Plate 1 x 2', base: '3023', category: 'Plates', size: null, quantity: 1, colours: new Map() };

test('a cell is found by what is in it, or by the name it was given', () => {
  const containers = [{ ...box('b', 2, 1), unitNames: { 2: 'Étagère' } }];
  const plan = makePlan([item('Plates', piece('3023', 5, 0.01))], { containers, fill: 1, rules: [] });
  assert.deepEqual([...findCells(plan, [plate], containers, '3023')], ['b#1.1']);
  assert.deepEqual([...findCells(plan, [], containers, 'etag')], ['b#2.1']);
});

test('a part that nobody listed is told to go with those like it, when one said to have others', async () => {
  const catalogue = await smallCatalogue();
  const project = { ...newProject('Ours'), containers: [box('b', 2, 1)], fill: 1, rules: [], withUsual: true };
  const plan = makePlan([item('Plates', piece('3023', 5, 0.01))], project);
  const collection = { parts: [plate], unknown: [] };
  const none = { meanings: new Map<string, string[]>(), small: new Set<string>() };
  const find = (said: string, withUsual = true) => foundOf({ project: { ...project, withUsual }, plan, collection }, catalogue, said, none);
  assert.deepEqual(find('3023').likely, undefined);
  const { parts, likely } = find('3024pr1');
  assert.deepEqual(parts.map(({ number }) => number), ['3024pr1']);
  assert.deepEqual(likely?.get('3024pr1')?.map(({ unit }) => unit), [1]);
  assert.deepEqual(find('3024pr1', false).parts, []);
});
