import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ProjectError } from '../../../src/model/project/reader.ts';
import { awayKey, emptyTable, named, putAwayFrom, readTable, resized, setAside, spotAt, takenBack, withSpot, withoutSpot } from '../../../src/model/table/table.ts';

const PHOTO = { width: 1000, height: 800 };

test('the groups of an assistant are put in the dots of the photo, whatever the size it saw', () => {
  const { spots } = readTable({ width: 500, groups: [{ parts: ['3001'], at: [[100, 50], [200, 60, 30]] }, { parts: ['3023'], at: [[1, 1]], isSure: false }] }, PHOTO);
  assert.deepEqual(spots, [
    { id: 1, x: 200, y: 100, reach: 40, parts: ['3001'], isSure: true },
    { id: 2, x: 400, y: 120, reach: 60, parts: ['3001'], isSure: true },
    { id: 3, x: 2, y: 2, reach: 40, parts: ['3023'], isSure: false },
  ]);
});

test('a group without a part is not sure, whatever it says', () => {
  assert.equal(readTable({ groups: [{ at: [[1, 1]], isSure: true }] }, PHOTO).spots[0].isSure, false);
});

test('what is not a table says where it goes wrong', () => {
  const where = (given: unknown) => {
    try {
      readTable(given, PHOTO);
    } catch (error) {
      return error instanceof ProjectError && error.where;
    }
    return null;
  };
  assert.deepEqual([where([]), where({}), where({ groups: [{ at: [[1]] }] }), where({ groups: [{ at: [[1, 'a']] }] }), where({ width: 0, groups: [] })],
    ['', 'groups', 'groups[0].at', 'groups[0].at', 'width']);
});

test('a circle is added, named, made larger within bounds, and taken out with what was put away of it', () => {
  const one = withSpot(withSpot(emptyTable(PHOTO), 10, 20), 500, 500);
  assert.deepEqual(one.spots.map(({ id, parts, isSure }) => [id, parts, isSure]), [[1, [], false], [2, [], false]]);
  const known = named(one, 2, '3001');
  assert.deepEqual([known.spots[1].parts, known.spots[1].isSure, known.spots[0].parts], [['3001'], true, []]);
  assert.deepEqual([resized(one, 1, 2), resized(one, 1, 99), resized(one, 1, 0)].map(({ spots }) => spots[0].reach), [80, 250, 10]);
  const away = putAwayFrom(putAwayFrom(known, [awayKey({ id: 2 }, '3001')]), [awayKey({ id: 21 }, '3001')]);
  assert.deepEqual(withoutSpot(away, 2).away, ['21 3001']);
  assert.deepEqual(withoutSpot(away, 2).spots.map(({ id }) => id), [1]);
});

test('a press finds the nearest circle, and a finger the one it covers', () => {
  const table = withSpot(withSpot(emptyTable(PHOTO), 100, 100), 150, 100);
  assert.equal(spotAt(table, 130, 100, 0)?.id, 2);
  assert.equal(spotAt(table, 100, 160, 0), null);
  assert.equal(spotAt(table, 100, 160, 70)?.id, 1);
});

test('what is put away is told once, and can be taken back', () => {
  const table = putAwayFrom(putAwayFrom(emptyTable(PHOTO), ['1 a', '2 b']), ['1 a']);
  assert.deepEqual(table.away, ['1 a', '2 b']);
  assert.deepEqual(takenBack(table, ['1 a']).away, ['2 b']);
});

test('what is set aside stays on the table until it is put away, or taken back', () => {
  const waiting = setAside(putAwayFrom(emptyTable(PHOTO), ['1 a', '2 b']), ['2 b', '3 c']);
  assert.deepEqual([waiting.away, waiting.aside], [['1 a'], ['2 b', '3 c']]);
  const settled = putAwayFrom(waiting, ['2 b']);
  assert.deepEqual([settled.away, settled.aside], [['1 a', '2 b'], ['3 c']]);
  assert.deepEqual([takenBack(settled, ['3 c']).aside, withoutSpot(settled, 3).aside], [[], []]);
});
