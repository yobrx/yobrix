// Finds parts as a person asks for them: by a number, or by the words of a name.
import type { PartTotal } from './parts.ts';

/** Without capitals nor accents, as one types when in a hurry. */
export const plain = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('en').replaceAll('×', 'x');
export const wordsOf = (said: string): string[] => plain(said).split(/\s+/).filter(Boolean);

/** A word is found by its beginning, and a number whole: "1x2" is not in "1 x 1 x 2/3", nor in "1 x 20". */
const startOf = (word: string): RegExp =>
  new RegExp(`(?<![\\p{L}\\d])${word.replace(/[^\p{L}\d\s]/gu, '\\$&')}${/\d$/.test(word) ? '(?!\\d)' : ''}`, 'u');

/** A number alone is that of a part, or its beginning when no part has it. */
export function findParts(parts: PartTotal[], said: string): PartTotal[] {
  const words = wordsOf(said);
  if (!words.length) return parts;
  const [first] = words;
  if (words.length === 1) {
    const same = parts.filter(({ number, base }) => plain(number) === first || plain(base) === first);
    if (same.length) return same;
  }
  const wanted = words.map(startOf);
  return parts.filter(({ number, name }) => {
    // "2x4" is written "2 x 4" in the catalogue.
    const text = plain(name);
    const joined = `${text} ${text.replace(/(\d) x (?=\d)/g, '$1x')}`;
    return (words.length === 1 && plain(number).startsWith(first)) || wanted.every((word) => word.test(joined));
  });
}
