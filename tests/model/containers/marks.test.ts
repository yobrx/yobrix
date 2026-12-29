import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COLOURS, SHADES, SYMBOLS } from '../../../src/model/containers/marks.ts';
import { containerOf } from '../../../src/model/project/containers.ts';
import { Reader } from '../../../src/model/project/reader.ts';
import { box } from '../plan/plan.kit.ts';

const read = (mark: object) => containerOf(new Reader({ ...box('a', 2, 1), marks: { 2: mark } }, 'one')).marks;

test('every colour, symbol and shade is read, and nothing else', () => {
  for (const colour of COLOURS) for (const symbol of SYMBOLS) assert.deepEqual(read({ colour, symbol }), { 2: { colour, symbol } });
  assert.deepEqual(read({ shade: SHADES, isPale: true }), { 2: { shade: SHADES, isPale: true } });
  assert.throws(() => read({ colour: 'gold' }), { fault: 'field', where: 'one.marks.2.colour' });
  assert.throws(() => read({ symbol: 'cat' }), { where: 'one.marks.2.symbol' });
  assert.throws(() => read({ shade: SHADES + 1 }), { where: 'one.marks.2.shade' });
});
