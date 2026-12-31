// A striped table with a red part on it: once it is cleared, the stripes go on where the part was.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clearTable } from '../../../src/model/table/cloth.ts';

const [WIDTH, HEIGHT] = [200, 160];
const RED = [200, 10, 10];
const PARTS = [{ x: 60, y: 60, reach: 12 }, { x: 80, y: 66, reach: 10 }];

/** `light`: what a dot adds to the stripe it is on. */
function photo(parts: typeof PARTS, light = (_x: number) => 0) {
  const data = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const stripe = (x % 20 < 10 ? 60 : 160) + light(x);
      const isPart = parts.some((part) => Math.hypot(part.x - x, part.y - y) < part.reach * 0.9);
      data.set([...(isPart ? RED : [stripe, stripe, stripe]), 255], (y * WIDTH + x) * 4);
    }
  }
  return { data, width: WIDTH, height: HEIGHT };
}
const farthest = (one: Uint8ClampedArray, other: Uint8ClampedArray): number =>
  one.reduce((far, value, i) => Math.max(far, Math.abs(value - other[i])), 0);

test('the stripes go on where the parts were, even when two parts touch', () => {
  const dots = photo(PARTS);
  assert.equal([...clearTable(dots, PARTS)].length, PARTS.length);
  assert.ok(farthest(dots.data, photo([]).data) <= 2);
});

test('the light of the place is kept', () => {
  const light = (x: number) => x / 4;
  const dots = photo(PARTS, light);
  [...clearTable(dots, PARTS)];
  assert.ok(farthest(dots.data, photo([], light).data) <= 12);
});

test('nothing changes outside the circles, and a part at the edge is no trouble', () => {
  const edge = [{ x: 0, y: 0, reach: 15 }];
  const dots = photo(edge);
  const before = photo(edge);
  [...clearTable(dots, edge)];
  const at = (30 * WIDTH + 30) * 4;
  assert.deepEqual(dots.data.slice(at), before.data.slice(at));
  assert.notEqual(dots.data[0], RED[0]);
});

test('a table that is all parts is left without a hole', () => {
  const all = [{ x: 100, y: 80, reach: 90 }];
  const dots = photo(all);
  [...clearTable(dots, all)];
  assert.ok(dots.data.every((value, i) => i % 4 < 3 || value === 255));
});
