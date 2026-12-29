import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contentsOf } from '../../../src/model/print/contents.ts';
import { listByNumber, listByPlace, listBySet } from '../../../src/model/print/lists.ts';
import { tilesOf } from '../../../src/model/print/tiles.ts';
import { smallCatalogue } from '../catalogue/catalogue.kit.ts';
import { place } from '../plan/plan.kit.ts';
import { all, bag, crate, now, part, plan } from './print.kit.ts';

const rules = [
  { id: 'off', on: false, kind: 'figures', container: 'case' } as const,
  place('r', { parts: ['4032'] }, { container: 'case', cells: [3] }),
  { id: 'f', on: true, kind: 'figures', container: 'bag' } as const,
];
const contents = contentsOf(plan, { rules }, now, all);
const said = contents.filled.map(({ cell, parts }) =>
  `${cell.container} ${cell.unit}.${cell.cell}: ${parts.map((one) => `${one.part} ${one.now}/${one.all}`).join(', ')}`);

test('what the plan leaves aside goes with its variants, where its rule says, or with most of its category', () => {
  assert.deepEqual(said, [
    'bag 1.1: 3001 4/4, 3001pr1 1/1, 3001pr2 0/2, head 0/7',
    'case 1.3: 3070b 6/6, soft 3/3, 4032 0/5',
    'case 1.1: 3024 9/12, 3023 20/20',
    'case 1.4: ',
    'bag 2.1: ',
  ]);
});

test('what found no room, or that nothing speaks of, is told apart; the sheets of stickers are not', () => {
  assert.deepEqual(contents.apart.map((one) => one.part), ['4215', 'rock']);
  assert.equal(plan.cells[0].items[0].pieces.length, 2, 'the plan itself does not change');
});

test('the list by number has every part once, with its place', () => {
  const lines = listByNumber(contents, plan);
  assert.deepEqual(lines.map((line) => line.part), ['3001', '3001pr1', '3001pr2', '3023', '3024', '3070b', '4032', '4215', 'head', 'rock', 'soft']);
  assert.deepEqual(lines.find((line) => line.part === '3024')?.places.map(({ cell }) => cell), [1]);
  assert.deepEqual(lines.find((line) => line.part === 'rock')?.places, []);
});

test('the list by place follows the boxes, and starts by what there is the most of', () => {
  const list = listByPlace(contents, plan);
  assert.deepEqual(list.map(({ cell }) => `${cell.container} ${cell.cell}`), ['case 1', 'case 3', 'bag 1']);
  assert.deepEqual(list[0].parts.map((one) => one.part), ['3023', '3024']);
});

test('the list by place goes by the codes written on the boxes, whatever their kind; those without one come last', () => {
  const told = (unitCodes?: Record<string, string>) => listByPlace(contents, plan, [crate, { ...bag, unitCodes }]).map(({ cell }) => `${cell.container} ${cell.cell}`);
  assert.deepEqual(told(), ['case 1', 'case 3', 'bag 1']);
  assert.deepEqual(told({ 1: '2' }), ['bag 1', 'case 1', 'case 3']);
  assert.deepEqual(told({ 1: 'A2' }), ['case 1', 'bag 1', 'case 3']);
  assert.deepEqual(told({ 1: 'A10' }), ['case 1', 'case 3', 'bag 1'], 'as a person counts');
});

test('the list of a set has its parts, built or not, where they go', async () => {
  const lines = listByNumber(contents, plan);
  const [list] = await listBySet([{ number: '10', quantity: 2, isBuilt: true, withSpares: true }], lines, await smallCatalogue());
  assert.equal(list.info?.name, 'House');
  assert.deepEqual(list.lines.map((one) => `${one.part} ${one.all} ${one.places.length}`), ['3001 6 1', '3024 6 1']);
});

test('a part and its variants have one picture, under the number without a print', () => {
  const told = (withVariants: boolean, ...numbers: [string, string][]) => {
    const parts = numbers.map(([number, base], i) => ({ ...part(number, 'Tiles', 1, base), part: number, now: 0, all: i + 1 }));
    return tilesOf(parts, withVariants).map(({ number, quantity, pictures }) => `${number} ${quantity} ${pictures}`);
  };
  assert.deepEqual(told(false, ['3069bpr1', '3069b'], ['3069b', '3069b'], ['2431', '2431']), ['2431 3 2431', '3069b 3 3069b,3069bpr1']);
  assert.deepEqual(told(true, ['3069bpr1', '3069b'], ['3069b', '3069b']), ['3069b 2 3069b', '3069bpr1 1 3069bpr1']);
  assert.deepEqual(told(false, ['3069bpr1', '3069b']), ['3069bpr1 1 3069bpr1'], 'alone, it keeps its own number');
  assert.deepEqual(told(false, ['973c27h03', '973c27h03'], ['973c01', '973c01']), ['973 3 973c01,973c27h03']);
});
