// Finds parts as a person asks for them: by a number, or by the words of a name.
import type { PartInfo } from '../catalogue/types.ts';

/** Without capitals nor accents, as one types when in a hurry. */
export const plain = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('en').replaceAll('×', 'x');
export const wordsOf = (said: string): string[] => plain(said).split(/\s+/).filter(Boolean);

/** A word is found by its beginning, and a number whole: "1x2" is not in "1 x 1 x 2/3", nor in "1 x 20". */
const startOf = (word: string): RegExp =>
  new RegExp(`(?<![\\p{L}\\d])${word.replace(/[^\p{L}\d\s]/gu, '\\$&')}${/\d$/.test(word) ? '(?!\\d)' : ''}`, 'u');

/** The words of the catalogue for those of a person, in their language. */
export interface OtherWords {
  /** By word typed, plain and in the singular: what the catalogue says instead. */
  meanings: Map<string, string[]>;
  /** What says nothing of a part: whole words, and the beginnings that end with an apostrophe. */
  small: Set<string>;
}
const NONE: OtherWords = { meanings: new Map(), small: new Set() };

export const singular = (word: string): string => plain(word).replace(/(?<=..)[sx]$/, '');
const wholeOf = (word: string): RegExp => new RegExp(`(?<![\\p{L}\\d])${word}(?:e?s)?(?![\\p{L}\\d])`, 'u');

/** Without the words that say nothing, unless there is nothing else. */
function tellingOf(words: string[], { small }: OtherWords): string[] {
  const telling = words.map((word) => {
    const [, start, rest] = /^(\p{L}')(.+)$/u.exec(word.replaceAll('’', "'")) ?? [];
    return start && small.has(start) ? rest : word;
  }).filter((word) => !small.has(word));
  return telling.length ? telling : words;
}

/** What the catalogue says for a word. One still being typed is known by its beginning, once no part has it. */
function meaningsOf(word: string, { meanings }: OtherWords, isInNames: () => boolean): string[] {
  const own = meanings.get(singular(word));
  if (own || word.length < 3 || isInNames()) return own ?? [];
  return [...meanings].filter(([typed]) => typed.startsWith(singular(word))).flatMap(([, said]) => said);
}

/** "2x4" is written "2 x 4" in the catalogue. */
const joined = (text: string): string => `${text} ${text.replace(/(\d) x (?=\d)/g, '$1x')}`;

/**
 * A number alone is that of a part, or its beginning when no part has it. Of a category, only what it names first counts: "Wheels and
 * Tyres" does not make a tyre of a wheel.
 */
export function findParts<T extends PartInfo>(parts: T[], said: string, others = NONE): T[] {
  const words = wordsOf(said);
  if (!words.length) return parts;
  const [first] = words;
  if (words.length === 1) {
    const same = parts.filter(({ number, base }) => plain(number) === first || plain(base) === first);
    if (same.length) return same;
  }
  const texts = parts.map((part) => ({ part, name: joined(plain(part.name)), category: plain(part.category) }));
  const wanted = tellingOf(words, others).map((word) => {
    const start = startOf(word);
    const isInNames = () => texts.some(({ name }) => start.test(name));
    return { start, meant: meaningsOf(word, others, isInNames).map(wholeOf) };
  });
  return texts.filter(({ part, name, category }) => (words.length === 1 && plain(part.number).startsWith(first))
    || wanted.every(({ start, meant }) => start.test(name) || meant.some((one) => one.test(name) || category.search(one) === 0)))
    .map(({ part }) => part);
}
