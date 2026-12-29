import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sayIn } from '../../src/i18n/words.ts';
import { cellLabel, unitLabel } from '../../src/told/labels.ts';
import { ruleTold } from '../../src/told/rules.ts';
import { box, place, size } from '../model/plan/plan.kit.ts';

const say = sayIn('en');
const container = {
  ...box('case', 2, 0.2, 6), unitNames: { 1: 'A · Plates' }, unitCodes: { 1: 'A' }, cellNames: { 1.1: 'A1 · Plate 1×2', 1.4: 'Tiles' }, cellCodes: { 1.1: 'A1' },
};

test('the code of a box is apart from its name', () => {
  assert.deepEqual([unitLabel(container, 1), unitLabel(container, 2)], [{ code: 'A', name: 'Plates' }, { code: '2', name: 'case' }]);
  assert.deepEqual(unitLabel(box('crate', 1, 1), 1), { code: '', name: 'crate' });
  const label = (cell: number, span = 1) => cellLabel(container, { unit: 1, cell, span });
  assert.deepEqual([label(1, 2), label(4), label(5)], [{ code: 'A1', name: 'Plate 1×2' }, { code: '4', name: 'Tiles' }, { code: '5', name: '' }]);
});

test('a rule says what goes where', () => {
  const told = (rule: Parameters<typeof ruleTold>[0]) => ruleTold(rule, [container], (part) => `#${part}`, say);
  assert.equal(told(place('r', { parts: ['1', '2'] }, { container: 'case', units: [1], cells: [1, 5] }, { reserve: true })),
    '#1, #2 → A · Plates, cell A1, 5 · nothing else there');
  assert.equal(told(place('r', { parts: ['1', '2', '3', '4', '5', '6'], word: 'round' }, { container: 'case' }, { only: true })),
    '#1, #2, #3, #4 and 2 others ; whose name has “round” → case · nowhere else');
  assert.equal(told(place('r', { categories: ['Tiles'], within: size(8) }, { container: 'gone' })), 'Tiles ; that hold in 8 × 8 × 8 mm → gone');
  assert.equal(told({ id: 'f', on: true, kind: 'figures', container: 'case' }), 'The figures together in case');
});
