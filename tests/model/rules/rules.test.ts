import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matches, namedOnes, takeMatching } from '../../../src/model/rules/rules.ts';
import { item, piece, place, size } from '../plan/plan.kit.ts';

const plates = [
  piece('3024', 1, 0.001, { name: 'Plate 1 x 1', size: size(8) }),
  piece('3024pr1', 1, 0.001, { name: 'Plate 1 x 1 with Print', base: '3024', size: size(8) }),
];

test('a rule is about a category, a number, a word or a size, and all that it says must be true', () => {
  const is = (match: Parameters<typeof matches>[0]) => matches(match, 'Plates', plates);
  assert.ok(is({ categories: ['plates', 'Bricks'] }) && !is({ categories: ['Bricks'] }));
  assert.ok(is({ parts: ['3024'] }) && is({ parts: ['3024PR1'] }) && !is({ parts: ['3023'] }));
  assert.ok(is({ word: ' print ' }) && !is({ word: 'slope' }));
  assert.ok(is({ within: size(20) }) && !is({ within: size(5) }));
  assert.ok(!is({ categories: ['Plates'], word: 'slope' }));
  assert.ok(!is({}) && !is({ categories: [], word: ' ' }), 'a rule that says nothing is about nothing');
});

test('a size that is not known is not said to be small', () => {
  assert.ok(!matches({ within: size(5) }, 'Plates', [piece('a', 1, 0)]));
});

test('a part is never cut from its variants', () => {
  const { taken, rest } = takeMatching([item('Plates', ...plates, piece('3023', 2, 0.002))], { word: 'print' });
  assert.deepEqual(taken.map(({ pieces }) => pieces.map(({ part }) => part)), [['3024', '3024pr1']]);
  assert.deepEqual(rest.map(({ litres, pieces }) => [litres, pieces.length]), [[0.004, 1]]);
});

test('only the rules that are on and name a unit or a cell hold its numbers', () => {
  const rules = [
    place('1', {}, { container: 'a' }), place('2', {}, { container: 'b', units: [1] }),
    place('3', {}, { container: 'c', cells: [1] }, { on: false }),
  ];
  assert.deepEqual([...namedOnes(rules)], ['b']);
});
