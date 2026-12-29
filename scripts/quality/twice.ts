// The code written twice: the same words and signs, one after the other, whatever the lines and the comments.
import type { Found } from './found.ts';
import type { Piece, Read } from './reading.ts';

/** A text is one word: a drawing or a long name in quotes is not code. */
const WORD = /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|[\p{L}\p{N}_$]+|[^\s\p{L}\p{N}_$]/gu;

/** The words of all the files in a row, as numbers; where each one is; and a number of its own between two files. */
function wordsOf(all: Read[]): { words: number[]; places: { read: Read; at: number }[] } {
  const known = new Map<string, number>();
  const words: number[] = [];
  const places: { read: Read; at: number }[] = [];
  all.forEach((read, i) => {
    // Two files that import the same things are not a copy.
    const imports = (read.whole.body as Piece[]).filter(({ type, source }) =>
      type === 'ImportDeclaration' || (/^Export/.test(type) && source));
    let next = 0;
    for (const { 0: word, index } of read.bare.matchAll(WORD)) {
      while (next < imports.length && imports[next].end <= index) next++;
      if (index >= (imports[next]?.start ?? Infinity)) continue;
      if (!known.has(word)) known.set(word, known.size);
      words.push(known.get(word)!);
      places.push({ read, at: index });
    }
    words.push(-1 - i);
    places.push({ read, at: read.text.length });
  });
  return { words, places };
}

/** What is written twice over `least` words or more, by pair of files. */
export function copies(all: Read[], least: number): Found[] {
  const { words, places } = wordsOf(all);
  const lineOf = (i: number) => places[i].read.lineAt(places[i].at);
  const same = (one: number, other: number) => {
    let length = 0;
    while (one + length < other && words[one + length] === words[other + length]) length++;
    return length;
  };
  // A number for each run of `least` words, had from that of the run before.
  const BASE = 16_777_619;
  let leaving = 1;
  for (let i = 0; i < least; i++) leaving = Math.imul(leaving, BASE);
  const found: Found[] = [];
  const met = new Map<number, number>();
  let [run, free] = [0, 0];
  words.forEach((word, i) => {
    run = (Math.imul(run, BASE) + word - (i < least ? 0 : Math.imul(leaving, words[i - least]))) | 0;
    const start = i - least + 1;
    if (start < free) return;
    const first = met.get(run);
    if (first === undefined) { met.set(run, start); return; }
    const length = same(first, start);
    if (length < least) return;
    free = start + length;
    const [one, other] = [places[first].read.file, places[start].read.file];
    found.push({
      key: one === other ? `${one} in itself` : `${one} and ${other}`,
      at: `${other}:${lineOf(start)}`, size: length, more: `to line ${lineOf(free - 1)}, as ${one}:${lineOf(first)}`,
    });
  });
  return found;
}
