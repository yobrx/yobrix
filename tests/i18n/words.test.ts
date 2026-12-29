import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LANGUAGES, languageOf, sayIn } from '../../src/i18n/words.ts';
import { type Key, en } from '../../src/lang/en.ts';

const places = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(([place]) => place).sort();

test('each language has the same keys, with the same places to fill', () => {
  for (const [language, words] of Object.entries(LANGUAGES)) {
    assert.deepEqual(Object.keys(words), Object.keys(en), language);
    for (const key of Object.keys(en) as Key[]) assert.deepEqual(places(words[key]), places(en[key]), `${language} ${key}`);
  }
});

test('the numbers are written as the language does, and what is missing is seen', () => {
  assert.equal(sayIn('en')('plan.empty', { count: 1234.56 }), 'Empty: 1,234.6');
  assert.match(sayIn('fr')('plan.empty', { count: 1234.56 }), /^Vides : 1\s234,6$/);
  assert.equal(sayIn('en')('plan.empty'), 'Empty: {count}');
});

test('the first language that we have is taken', () => {
  assert.deepEqual([languageOf(undefined, 'de_DE', 'fr_FR.UTF-8'), languageOf('en', 'fr'), languageOf('C')], ['fr', 'en', 'en']);
});
