import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renumber } from '../../../src/model/plan/numbering.ts';
import { cellsInOrder, placesOf } from '../../../src/model/plan/places.ts';
import { cellsOf, makePlan } from '../../../src/model/plan/plan.ts';
import type { FigureBox } from '../../../src/model/plan/types.ts';
import { box, item, labels, piece } from './plan.kit.ts';

test('the units and their cells follow the alphabet, the empty ones last, and the box of the figures is followed', () => {
  const cells = cellsOf([box('c', 3, 1, 2)], 1);
  const fill = (at: number, label: string) => cells[at].items.push(item(label, piece(label, 1, 0.1)));
  fill(1, 'Z');
  fill(4, 'M');
  fill(5, 'B');
  const figures: FigureBox = { container: 'c', unit: 1, needed: 0, capacity: 0, overflow: 0 };
  renumber(cells, ['c'], figures);
  const seen = cellsInOrder({ cells, containers: [] }).map((cell) => `${cell.unit}.${cell.cell} ${labels(cell).join()}`);
  assert.deepEqual(seen, ['1.1 B', '1.2 M', '2.1 Z', '2.2 ', '3.1 ', '3.2 ']);
  assert.equal(figures.unit, 2);
});

test('a part is found in its cell, and in all of them when it is cut', () => {
  const plan = makePlan([item('A', piece('a', 1, 0.1)), item('B', piece('b', 30, 0.1))], { containers: [box('c', 4, 1)], fill: 1, rules: [] });
  const places = placesOf(plan);
  assert.equal(places.get('a')?.length, 1);
  assert.deepEqual(places.get('b')?.map(({ unit }) => unit), [1, 2, 3, 4]);
  assert.equal(places.get('c'), undefined);
});
