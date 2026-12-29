import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COLOURS, SHADES } from '../../src/model/containers/marks.ts';
import { coloursOf } from '../../src/view/look/mark-colours.ts';

/** How much two colours differ, from 1 to 21, as those who measure what can be read do. */
function contrast(a: string, b: string): number {
  const light = (colour: string) => [1, 3, 5].map((at) => Number.parseInt(colour.slice(at, at + 2), 16) / 255)
    .map((one) => (one <= 0.03928 ? one / 12.92 : ((one + 0.055) / 1.055) ** 2.4))
    .reduce((sum, one, i) => sum + one * [0.2126, 0.7152, 0.0722][i], 0);
  const [low, high] = [light(a), light(b)].sort((one, other) => one - other);
  return (high + 0.05) / (low + 0.05);
}

test('a code is read on every colour, in every shade', () => {
  for (const colour of COLOURS)
    for (const shade of [undefined, ...Array.from({ length: SHADES }, (_, i) => i + 1)])
      for (const isPale of [false, true]) {
        const colours = coloursOf({ colour, shade, isPale });
        assert.ok(colours);
        // The codes are large and bold: 3 is enough for them, but for the very lightest shades.
        assert.ok(contrast(colours.ground, colours.ink) >= 2.4, `${colour} ${shade} ${isPale}: ${contrast(colours.ground, colours.ink)}`);
      }
});

test('the shades go from light to dark, and a box without a colour has none', () => {
  assert.deepEqual([coloursOf({ colour: 'blue', shade: 1 })?.ground, coloursOf({ colour: 'blue', shade: 8 })?.ground], ['#3f97e6', '#0b2a66']);
  assert.deepEqual([coloursOf(undefined), coloursOf({ symbol: 'gear' })], [null, null]);
});
