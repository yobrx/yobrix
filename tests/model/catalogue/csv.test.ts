import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rowsOf } from '../../../src/model/catalogue/csv.ts';

const rows = (text: string, ...columns: string[]) => [...rowsOf(text, 'file', columns)];

test('the columns are found by their name, whatever their order', () => {
  assert.deepEqual(rows('\uFEFFa,b,c\r\n1,2,3\r\n\r\n4,,6', 'c', 'b'), [['3', '2'], ['6', '']]);
});

test('a field in quotes may hold commas, quotes and ends of line', () => {
  assert.deepEqual(rows('a,b\n"1,""x""\ny",2\n3,"4"\n"",5\n6,\n', 'a', 'b'), [['1,"x"\ny', '2'], ['3', '4'], ['', '5'], ['6', '']]);
});

test('a missing column is told', () => {
  assert.throws(() => rows('a,b\n1,2', 'a', 'd'), /file: no column d/);
});

test('a long file is read in no time', () => {
  const start = performance.now();
  assert.equal(rows(`a,b\n${'1,2\n'.repeat(300_000)}`, 'b').length, 300_000);
  // Reading the rest of the file for each line took minutes.
  assert.ok(performance.now() - start < 5000);
});
