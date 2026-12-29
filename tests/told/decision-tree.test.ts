import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sayIn } from '../../src/i18n/words.ts';
import type { Answer } from '../../src/model/print/decision-tree.ts';
import { answerTold, sizesTold } from '../../src/told/decision-tree.ts';

const say = sayIn('en');
const sizes = (...sides: [number, number][]) => sides.map(([width, length]) => ({ width, length, height: 1 })) as NonNullable<Answer['sizes']>;
const answer = (told: Partial<Answer>, unitNames: Record<number, string> = { 1: 'Long bricks' }) => {
  const container = { id: 'box', name: 'Box', count: 2, cells: 1, unitNames };
  const place = { container, unit: 1, filled: { cell: { container: 'box', unit: 1, cell: 1, span: 1 }, parts: [] } };
  const examples = [{ tile: { name: 'Brick Sloped 45° 2 x 1' }, studs: null }];
  return answerTold({ sizes: null, isTall: false, isShared: false, place, examples, ...told } as unknown as Answer, say);
};

test('sizes are said from the smallest to the largest', () => {
  assert.equal(sizesTold(sizes([1, 8], [1, 16]), say), '1×8 to 1×16');
  assert.equal(sizesTold(sizes([1, 1], [16, 16]), say, 'from'), 'from 1×1 to 16×16');
  assert.equal(sizesTold(sizes([1, 6], [1, 6]), say, 'from'), '1×6');
  assert.equal(sizesTold(sizes([0, 2], [0, 7]), say), '2 to 7 long');
});

test('the name of the box is said when the size is not enough, or that of a part when the box has none', () => {
  const one = sizes([1, 1], [1, 1]);
  assert.deepEqual(answer({ sizes: one }), { size: '1×1', name: '' });
  assert.deepEqual(answer({ sizes: one, isTall: true, isShared: true }), { size: '1×1, high', name: 'Long bricks' });
  assert.deepEqual(answer({}), { size: '', name: 'Long bricks' });
  assert.deepEqual(answer({}, {}), { size: '', name: 'Slope 2×1' });
});
