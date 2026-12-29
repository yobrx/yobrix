import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawingsFor } from '../../../src/model/ldraw/drawings.ts';

const drawn = ['3001', '3626b', '973c01', '10', 'far'].map((part) => `parts/${part}.dat`);
const relations = [
  { type: 'A', child: 'x', parent: '3001' }, { type: 'M', child: 'x', parent: '3626b' },
  { type: 'P', child: 'a', parent: 'b' }, { type: 'P', child: 'b', parent: 'c' }, { type: 'P', child: 'c', parent: 'far' },
  { type: 'P', child: 'z', parent: 'a' },
];
const drawingOf = drawingsFor(relations, (file) => drawn.includes(file));
const seen = (part: string) => drawingOf(part)?.slice('parts/'.length, -'.dat'.length);

test('its own drawing first, then the closest kin: a mould before one that can stand for it', () => {
  assert.deepEqual(['3001', '3626B', 'x'].map(seen), ['3001', '3626b', '3626b']);
});
test('three hops at most', () => assert.deepEqual([seen('a'), seen('z')], ['far', undefined]));
test('at last a simpler number: without its print, then without its ends', () => {
  assert.deepEqual(['3001pr0042', '973c12h3', '10ab', 'none'].map(seen), ['3001', '973c01', '10', undefined]);
});
