import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sayIn } from '../../src/i18n/words.ts';
import { findParts, singular } from '../../src/model/parts/find.ts';
import type { PartTotal } from '../../src/model/parts/parts.ts';
import { otherWords } from '../../src/told/other-words.ts';

const part = (number: string, name: string, category: string): PartTotal =>
  ({ number, name, base: number, category, size: null, quantity: 1, colours: new Map() });
const parts = [
  part('28739', 'Control Unit, Powered Up', 'Electronics'), part('55423', 'Wheel 8 x 9', 'Wheels and Tyres'), part('80440', 'Wheelchair', 'Minifig Accessories'),
  part('3020', 'Plate 2 x 4', 'Plates'), part('3001', 'Brick 2 x 4', 'Bricks'), part('4207', 'Ladder 9.6cm', 'Bars, Ladders and Fences'),
  part('3626', 'Head Smile', 'Minifig Heads'),
];
const found = (said: string, language: 'en' | 'fr' = 'fr') => findParts(parts, said, otherWords(sayIn(language))).map(({ number }) => number);

test('the words of a person find what the catalogue calls otherwise', () => {
  assert.deepEqual([found('manette'), found('Télécommandes'), found('manette de train')], [['28739'], ['28739'], ['28739']]);
  assert.deepEqual(found('controller', 'en'), ['28739']);
  assert.deepEqual([found('plaque 2x4'), found('briques 2 x 4')], [['3020'], ['3001']]);
  assert.deepEqual(found('figurine'), ['80440', '3626']);
});

test('a word that is meant is found whole, and the English one by its beginning as before', () => {
  assert.deepEqual([found('roue'), found('wheel')], [['55423'], ['55423', '80440']]);
  assert.deepEqual([found('manet'), found('pneu')], [['28739'], []]);
  assert.deepEqual([found('d’une roue'), found("l'échelle"), found('plate')], [['55423'], ['4207'], ['3020']]);
});

test('a word is written once, and always means something', () => {
  for (const language of ['en', 'fr'] as const) {
    const typed = sayIn(language)('search.words').split('\n').flatMap((line) => {
      assert.match(line, /^[^=]+ = [^=]+$/);
      return line.split('=')[0].split(',').map((word) => singular(word.trim()));
    });
    assert.deepEqual(typed.filter((word, i) => typed.indexOf(word) !== i), [], language);
  }
});
