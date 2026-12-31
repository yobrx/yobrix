import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matSheets } from '../../../src/model/table/mat.ts';

const sheets = matSheets();

test('each zone of the mat has a name of its own, that reads from left to right, then down', () => {
  const zones = sheets.flatMap((sheet) => sheet.zones);
  assert.deepEqual([zones.length, new Set(zones).size], [144, 144]);
  assert.deepEqual([sheets[0].zones.slice(0, 5), sheets[4].zones[0], sheets[11].zones.at(-1)], [['G1', 'H1', 'J1', 'K1', 'G2'], 'L4', 'T12']);
});

test('a sheet is cut where another comes beside it, and lies under the one on its left', () => {
  assert.deepEqual([0, 2, 4, 11].map((i) => [sheets[i].isCutRight, sheets[i].isCutBelow, sheets[i].under]),
    [[true, true, null], [false, true, 2], [true, true, 4], [false, false, 11]]);
});

test('no two marks look alike, whichever way the photo is turned, and each has its black edge', () => {
  const turned = (mark: [number, number][]) => mark.map(([x, y]): [number, number] => [5 - y, x]);
  const written = (mark: [number, number][]) => mark.map(String).sort((one, other) => one.localeCompare(other)).join(' ');
  const all = sheets.flatMap(({ mark }) => [mark, turned(mark), turned(turned(mark)), turned(turned(turned(mark)))].map(written));
  assert.equal(new Set(all).size, all.length);
  for (const { mark } of sheets) assert.equal(mark.filter(([x, y]) => x % 5 === 0 || y % 5 === 0).length, 20);
});
