import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  changedContainer, changedSet, marked, renamed, shiftedRule, switchedRule, withContainer, withLabels, withRuleFor, withSets,
  withoutContainer,
  withoutRule, withoutSet,
} from '../../../src/model/project/changes.ts';
import { newProject } from '../../../src/model/project/project.ts';

const empty = newProject('Home');
const crate = { name: 'Crate', count: 2, cells: 1, litres: 1, inside: null };

test('sets are added, counted, changed and taken out', () => {
  const two = withSets(withSets(empty, ['10-1', '20-1']), ['10-1']);
  assert.deepEqual(two.sets.map(({ number, quantity }) => [number, quantity]), [['10-1', 2], ['20-1', 1]]);
  assert.equal(changedSet(two, '20-1', { isBuilt: true }).sets[1].isBuilt, true);
  assert.deepEqual(withoutSet(two, '10-1').sets.map(({ number }) => number), ['20-1']);
  assert.deepEqual(empty.sets, []);
});

test('a container goes with what sent something to it', () => {
  const one = withContainer(withContainer(empty, crate), crate);
  assert.deepEqual(one.containers.map(({ id }) => id), ['box-1', 'box-2']);
  const ruled = withRuleFor(withRuleFor(one, { word: 'wheel' }, 'box-1', 2), { categories: ['Plates'] }, 'box-2');
  const held = [1, 2].map((n) => ({ container: `box-${n}`, unit: 1, cell: 1, span: 1, parts: { a: 1 } }));
  const labelled = withLabels(withLabels(ruled, { margin: 5 }), { faces: { 'box-1': { top: 'both' }, 'box-2': {} } });
  const left = withoutContainer({ ...labelled, held }, 'box-1');
  assert.deepEqual(left.labels, { margin: 5, faces: { 'box-2': {} } });
  assert.deepEqual(left.containers.map(({ id }) => id), ['box-2']);
  assert.deepEqual(left.held?.map(({ container }) => container), ['box-2']);
  assert.deepEqual(left.rules.map(({ id }) => id), ['rule-2', 'figures', 'small']);
  assert.equal(changedContainer(one, 'box-2', { count: 5 }).containers[1].count, 5);
});

test('names and marks are written and taken out', () => {
  const one = withContainer(empty, crate);
  const named = renamed(renamed(one, 'box-1', { names: 'unitNames', unit: 2, text: 'Plates' }), 'box-1', { names: 'cellCodes', unit: 1, cell: 3, text: 'A3' });
  assert.deepEqual([named.containers[0].unitNames, named.containers[0].cellCodes], [{ 2: 'Plates' }, { 1.3: 'A3' }]);
  assert.deepEqual(renamed(named, 'box-1', { names: 'unitNames', unit: 2, text: ' ' }).containers[0].unitNames, {});
  const blue = marked(marked(one, 'box-1', 1, { colour: 'blue', shade: 2 }), 'box-1', 1, { shade: undefined, symbol: 'plate' });
  assert.deepEqual(blue.containers[0].marks, { 1: { colour: 'blue', symbol: 'plate' } });
});

test('rules are put in order, switched off and taken out', () => {
  assert.deepEqual(shiftedRule(empty, 'small', -1).rules.map(({ id }) => id), ['small', 'figures']);
  assert.equal(shiftedRule(empty, 'small', 1), empty);
  assert.equal(switchedRule(empty, 'small', false).rules[1].on, false);
  assert.deepEqual(withoutRule(empty, 'small').rules.map(({ id }) => id), ['figures']);
});
