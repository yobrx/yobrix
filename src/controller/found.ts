// Where is this part? By its number, by the words of its name, or by the name one gave to a cell.
import type { Container } from '../model/containers/containers.ts';
import { nameOfCell, unitName } from '../model/containers/names.ts';
import type { PartTotal } from '../model/parts/parts.ts';
import { placeKey } from '../model/plan/held.ts';
import type { Plan } from '../model/plan/types.ts';
import { piecesIn } from '../model/project/moves.ts';

/** Without capitals nor accents, as one types when in a hurry. */
const plain = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('en').replaceAll('×', 'x');
const wordsOf = (said: string): string[] => plain(said).split(/\s+/).filter(Boolean);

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

/** The cells, by `placeKey`, that hold one of these parts, or whose name says it. */
export function findCells({ cells }: Pick<Plan, 'cells'>, parts: PartTotal[], containers: Container[], said: string): Set<string> {
  const words = wordsOf(said);
  const numbers = new Set(parts.map(({ number }) => number));
  const byId = new Map(containers.map((one) => [one.id, one]));
  return new Set(cells.filter((cell) => {
    if (piecesIn(cell).some(({ part }) => numbers.has(part))) return true;
    const own = byId.get(cell.container);
    const name = own ? plain(`${unitName(own, cell.unit)} ${nameOfCell(own, cell)}`) : '';
    return words.every((word) => name.includes(word));
  }).map(placeKey));
}
