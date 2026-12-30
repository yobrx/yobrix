import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findsOf } from '../../src/controller/finds.ts';
import type { PartTotal } from '../../src/model/parts/parts.ts';
import { placeKey } from '../../src/model/plan/held.ts';
import { makePlan } from '../../src/model/plan/plan.ts';
import { sayIn } from '../../src/i18n/words.ts';
import { placeLabel, sortTold } from '../../src/told/labels.ts';
import { box, item, piece } from '../model/plan/plan.kit.ts';

const part = (number: string, quantity = 1): PartTotal =>
  ({ number, name: number, base: number, category: '', size: null, quantity, colours: new Map() });

test('the place that holds the most pieces of what is found comes first, then what is nowhere', () => {
  const items = [item('Torsos', piece('t', 1, 0.95)), item('Webs', piece('w1', 1, 0.2), piece('w2', 5, 0.02))];
  const plan = makePlan(items, { containers: [box('b', 2, 1)], fill: 1, rules: [] });
  const cells = new Set(plan.cells.map(placeKey));
  const order = (parts: PartTotal[]) => findsOf(plan, { parts, cells }).parts.map(({ part: { number } }) => number);
  assert.deepEqual(order([part('t'), part('gone'), part('w1'), part('w2', 5)]), ['w2', 'w1', 't', 'gone']);
  // The cell of the torsos holds no web: only its name can have been found.
  assert.deepEqual(findsOf(plan, { parts: [part('w1')], cells }).named, plan.cells.filter(({ items: [own] }) => own.label === 'Torsos'));
  assert.equal(findsOf(plan, { parts: Array.from({ length: 70 }, (_, i) => part(`${i}`)), cells }).more, 10);
});

test('a place is told by its code, its name, and the box it is carried in', () => {
  const large = { ...box('large', 1, 30), unitCodes: { 1: '21' } };
  const small = { ...box('small', 1, 2), unitCodes: { 1: '9' }, unitNames: { 1: 'Plants' }, packedIn: { 1: { container: 'large', unit: 1 } } };
  assert.deepEqual(placeLabel(small, { unit: 1, cell: 1, span: 1 }, [large, small]), { code: '9', name: 'Plants', inside: '21' });
  assert.equal(placeLabel(small, { unit: 1, cell: 1, span: 1 }, [small]).inside, '');
});

test('the sort of a box is told with the litres that are written on it', () => {
  const inside = { length: 120, width: 72, height: 78 };
  const say = sayIn('fr');
  assert.equal(sortTold(box('b', 1, 0.65, 1, inside), say), 'Boîte 0,65 L');
  assert.equal(sortTold(box('b', 1, 3), say), 'Sachet 3 L');
  assert.equal(sortTold(box('b', 1, 0.172, 22, inside), say), 'Valisette');
});
