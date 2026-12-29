import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Block, treePages } from '../../../src/model/print/tree-pages.ts';

const ROOM = { height: 100, title: 10, gap: 2 };
const asked = (count: number, line = 5): Block => ({ head: 5, lines: Array.from({ length: count }, () => line) });
const told = (...families: Block[][]) => treePages(families, ROOM).map((parts) => parts.map(({ family, isNext, columns }) =>
  `${family}${isNext ? ' next' : ''}: ${columns.map((column) => column.map(({ question, from, to }) => `${question}[${from}-${to}]`).join(' ')).join(' | ')}`));

test('two families hold on one sheet, their questions side by side, and one without questions is on none', () => {
  assert.deepEqual(told([asked(3), asked(3)], [], [asked(2), asked(2)]), [['0: 0[0-3] | 1[0-3]', '2: 0[0-2] | 1[0-2]']]);
});

test('what does not hold goes on the next sheet, which says that it is the rest', () => {
  assert.deepEqual(told([asked(10), asked(10), asked(10)], [asked(2)]), [['0: 0[0-10] | 1[0-10]'], ['0 next: 2[0-10] | ', '1: 0[0-2] | ']]);
});

test('only a long question is cut, and never to leave one answer alone', () => {
  assert.deepEqual(told([asked(14)]), [['0: 0[0-7] | 0[7-14]']]);
  assert.deepEqual(told([asked(12)]), [['0: 0[0-12] | ']]);
  assert.deepEqual(told([asked(35)]), [['0: 0[0-17] | 0[17-33]'], ['0 next: 0[33-35] | ']]);
});

test('nothing is lost, and nothing comes twice', () => {
  const families = [[asked(30), asked(4), asked(9)], [asked(1)], [asked(12), asked(13), asked(2), asked(40)]];
  const seen = treePages(families, ROOM).flat().flatMap(({ family, columns }) => columns.flat()
    .flatMap(({ question, from, to }) => Array.from({ length: to - from }, (_, i) => `${family}.${question}.${from + i}`)));
  const all = families.flatMap((blocks, family) => blocks.flatMap(({ lines }, question) => lines.map((_, i) => `${family}.${question}.${i}`)));
  assert.deepEqual(seen, all);
});
