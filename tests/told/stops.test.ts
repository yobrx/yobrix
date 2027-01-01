// What lies on a table, box by box: each trip is made once, and nothing that was seen is left out.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sayIn } from '../../src/i18n/words.ts';
import type { Container } from '../../src/model/containers/containers.ts';
import type { Cell } from '../../src/model/plan/types.ts';
import { stopsOf, tableStopsOf } from '../../src/told/stops.ts';

const inside = { length: 100, width: 100, height: 50 };
const box = (id: string, more: Partial<Container>): Container => ({ id, name: id, count: 1, cells: 1, litres: 2, inside, ...more });
const containers = [
  box('bag', { unitCodes: { 1: '23' }, inside: null }),
  box('small', { unitCodes: { 1: '3' }, packedIn: { 1: { container: 'large', unit: 1 } } }),
  box('large', { unitCodes: { 1: '21' } }),
  box('case', { count: 2, cells: 12, unitCodes: { 1: 'A', 2: 'B' }, cellCodes: { '1.2': 'A2', '1.10': 'A10', '2.1': 'B1' } }),
];
const at = (container: string, unit = 1, cell = 1): Cell => ({ container, unit, cell, span: 1, inside, capacity: 2, used: 0, items: [] });
const homes = new Map(Object.entries({ a2: at('case', 1, 2), a10: at('case', 1, 10), b1: at('case', 2, 1), three: at('small'), bag: at('bag') }));
const stops = (...all: string[][]) => stopsOf(all.map((parts) => ({ parts })), (part) => homes.get(part), containers, sayIn('en'));

test('the cases come first, then what is carried in a large box, then the others; ten comes after two', () => {
  assert.deepEqual(stops(['bag'], [], ['three'], ['b1'], ['a10'], ['a2']).map(({ code, trip }) => `${code} ${trip}`),
    ['A2 Case A', 'A10 Case A', 'B1 Case B', '3 Box 21', '23 Other boxes and bags', '? Other boxes and bags']);
});

test('what goes in one box makes one stop, wherever it is on the table', () => {
  const [one, ...others] = stops(['a2'], ['a2']);
  assert.deepEqual([one.entries.length, others.length], [2, 0]);
});

test('a pile that goes in two boxes is told for each; two parts of one box are told once', () => {
  assert.deepEqual(stops(['a2', 'b1']).map(({ code, entries }) => [code, entries.length]), [['A2', 1], ['B1', 1]]);
  assert.deepEqual(stops(['a2', 'a2']).map(({ entries }) => entries.map(({ parts }) => parts)), [[['a2']]]);
});

test('a part without a place is not given one, and does not hold back the others of its pile', () => {
  assert.deepEqual(stops(['a2', 'nowhere']).map(({ code, cell, entries }) => [code, !!cell, entries[0].parts]),
    [['A2', true, ['a2']], ['?', false, ['nowhere']]]);
});

test('on a table, what is not known or has no box leaves first, and says so', () => {
  const all = [['bag'], [], ['a2', 'nowhere']].map((parts) => ({ parts }));
  const found = tableStopsOf(all, (part) => homes.get(part), containers, sayIn('en'));
  assert.deepEqual(found.map(({ code, trip, entries }) => `${code} ${trip}: ${entries.length}`),
    ['? To look at again: 2', 'A2 Case A: 1', '23 Other boxes and bags: 1']);
  assert.match(found[0].kind, /photo/);
});
