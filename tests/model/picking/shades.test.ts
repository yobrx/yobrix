import assert from 'node:assert/strict';
import { test } from 'node:test';
import { farFrom, isClear, paintOf } from '../../../src/model/picking/shades.ts';

const colour = (name: string, hex: string) => ({ id: 0, name, hex });

test('a dark purple is not near a dark grey, whatever their numbers say', () => {
  const grey = colour('Dark Bluish Gray', '6C6E68');
  assert.ok(farFrom(grey, colour('Light Bluish Gray', 'A0A5A9')) < farFrom(grey, colour('Dark Purple', '3F3691')));
  assert.equal(farFrom(grey, grey), 0);
});

test('one sees through what the catalogue calls so', () => {
  assert.deepEqual(['Trans-Red', 'Glitter Trans-Clear', 'Red', 'Transit Grey'].map((name) => isClear({ name })), [true, true, false, false]);
});

test('a drawing takes the colour where it is lit, and black keeps its edges', () => {
  const painted = (hex: string, grey: number) => paintOf({ hex }).map(({ slope, add }) => Math.round((slope * grey + add) * 255));
  const near = (all: number[], wanted: number[]) => all.forEach((one, i) => assert.ok(Math.abs(one - wanted[i]) < 12, `${all} is not ${wanted}`));
  near(painted('FFFFFF', 0.8), [255, 255, 255]);
  near(painted('0055BF', 0.76), [50, 108, 185]);
  const [lit, dark] = [painted('000000', 0.8)[0], painted('000000', 0.35)[0]];
  assert.ok(lit - dark > 25 && lit < 70, `${lit} ${dark}`);
});
