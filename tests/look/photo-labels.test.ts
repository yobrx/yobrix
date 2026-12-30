// The labels on a photo of parts: in the photo, apart from each other, and not over a part.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Pointed, type Spot, placeLabels, sizeOf } from '../../scripts/look/photo-labels.ts';

const FRAME = { x: 100, y: 50, width: 1000, height: 1000 };
const LETTER = 30;
const covers = (text: string, [x, y]: Spot, [px, py]: Spot): boolean => {
  const [width, height] = sizeOf(text, LETTER);
  return Math.abs(x - px) < width / 2 && Math.abs(y - py) < height / 2;
};

test('a label stays in the photo, even for a part in its corner', () => {
  const corners: Spot[] = [[105, 55], [1095, 55], [105, 1045], [1095, 1045]];
  placeLabels(corners.map((at) => ({ text: 'B13', at: [at] })), FRAME, LETTER).forEach(([x, y]) => {
    const [width, height] = sizeOf('B13', LETTER);
    assert.ok(x - width / 2 >= 100 && x + width / 2 <= 1100, `${x} is out`);
    assert.ok(y - height / 2 >= 50 && y + height / 2 <= 1050, `${y} is out`);
  });
});

test('the labels of parts that are close hide neither a part nor each other', () => {
  const all: Pointed[] = [[500, 500], [600, 500], [500, 600], [600, 600]].map(([x, y]) => ({ text: 'E12', at: [[x, y]] }));
  const placed = placeLabels(all, FRAME, LETTER);
  const [width, height] = sizeOf('E12', LETTER);
  placed.forEach((label, i) => {
    all.forEach(({ at }) => assert.ok(!covers('E12', label, at[0]), `label ${i} hides a part`));
    placed.slice(i + 1).forEach(([x, y]) => {
      assert.ok(Math.abs(x - label[0]) >= width || Math.abs(y - label[1]) >= height, `label ${i} lies on another`);
    });
  });
});

test('a label that was given its place keeps it, and the others leave it free', () => {
  const free = placeLabels([{ text: '7', at: [[500, 500]] }], FRAME, LETTER)[0];
  const [first, second] = placeLabels([{ text: '7', at: [[500, 500]] }, { text: '6', at: [[900, 900]], label: free }], FRAME, LETTER);
  assert.deepEqual(second, free);
  assert.notDeepEqual(first, free);
});
