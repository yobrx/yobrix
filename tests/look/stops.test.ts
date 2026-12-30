// The parts of a photo, box by box: each trip is made once, and nothing that was seen is left out.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Group } from '../../scripts/look/groups.ts';
import { stopsOf } from '../../scripts/look/stops.ts';
import type { Shelf } from '../../scripts/look/shelf.ts';
import { sayIn } from '../../src/i18n/words.ts';
import type { Container } from '../../src/model/containers/containers.ts';

const inside = { length: 100, width: 100, height: 50 };
const box = (id: string, more: Partial<Container>): Container => ({ id, name: id, count: 1, cells: 1, litres: 2, inside, ...more });
const containers = [
  box('bag', { unitCodes: { 1: '23' }, inside: null }),
  box('small', { unitCodes: { 1: '3' }, packedIn: { 1: { container: 'large', unit: 1 } } }),
  box('large', { unitCodes: { 1: '21' } }),
  box('case', { count: 2, cells: 12, unitCodes: { 1: 'A', 2: 'B' }, cellCodes: { '1.2': 'A2', '1.10': 'A10', '2.1': 'B1' } }),
];
const at = (container: string, unit = 1, cell = 1) => ({ container, unit, cell, span: 1 });
const homes = { a2: [at('case', 1, 2), at('bag')], a10: [at('case', 1, 10)], b1: [at('case', 2, 1)], three: [at('small')], bag: [at('bag')] };
const shelf = { project: { containers }, places: new Map(Object.entries(homes)) } as unknown as Shelf;
const stops = (...groups: Group[]) => stopsOf(groups, shelf, 1000, sayIn('en'));
const seen = (part: string): Group => ({ parts: [part], at: [[10, 20]] });

test('the cases come first, then what is carried in a large box, then the others; ten comes after two', () => {
  const all = stops(seen('bag'), { at: [[1, 1]] }, seen('three'), seen('b1'), seen('a10'), seen('a2'));
  assert.deepEqual(all.map(({ code, trip }) => `${code} ${trip}`),
    ['A2 Case A', 'A10 Case A', 'B1 Case B', '3 Box 21', '23 Other boxes and bags', '? Other boxes and bags']);
});

test('the parts of one box make one stop, wherever they are on the table', () => {
  const [one, ...others] = stops(seen('a2'), { parts: ['a2'], at: [[500, 600, 45]], isSure: false });
  assert.deepEqual(others, []);
  assert.deepEqual(one.rings, [{ x: 10, y: 20, reach: 40, isSure: true }, { x: 500, y: 600, reach: 45, isSure: false }]);
});

test('a pile that goes in two boxes is circled for each; two parts of one box are circled once', () => {
  assert.deepEqual(stops({ parts: ['a2', 'b1'], at: [[1, 1]] }).map(({ code, rings }) => [code, rings.length]), [['A2', 1], ['B1', 1]]);
  assert.deepEqual(stops({ parts: ['a2', 'a2'], at: [[1, 1]] }).map(({ rings }) => rings.length), [1]);
});

test('a part without a place is not given one', () => {
  const [one, ...others] = stops({ parts: ['a2', 'nowhere'], at: [[1, 1]] });
  assert.deepEqual([one.code, one.rings[0].isSure, others.length], ['?', false, 0]);
});
