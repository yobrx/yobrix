// Which questions of the decision tree go on which sheet, in two columns: each sheet can then say which families it is about.

/** A question as it is on paper: how high it is without its answers, then each of them. All in the same unit. */
export interface Block {
  head: number;
  lines: number[];
}
/** What is around the questions: a family takes `title` more, and there is `gap` under each question. */
export interface Room {
  height: number;
  title: number;
  gap: number;
}
/** Some answers of a question, from `from` until before `to`. */
export interface Piece {
  question: number;
  from: number;
  to: number;
}
export interface Part {
  family: number;
  /** It began on a sheet before. */
  isNext: boolean;
  columns: [Piece[], Piece[]];
}

/** From how many answers a question may go on in the next column. */
const LONG = 12;
/** No fewer answers than that are left alone. */
const FEW = 2;

const sum = (all: number[]) => all.reduce((total, one) => total + one, 0);

/** How many of these answers hold; none when so few would be left alone that it is better not to cut. */
function holding(lines: number[], room: number): number {
  const over = lines.findIndex((_, i) => sum(lines.slice(0, i + 1)) > room);
  if (over < 0) return lines.length;
  const most = Math.min(over, lines.length - FEW);
  return most < FEW ? 0 : most;
}

/** Fills one column, and says what is left. */
function fill(pieces: Piece[], blocks: Block[], { height, gap }: Room): [Piece[], Piece[]] {
  const column: Piece[] = [];
  let left = height;
  for (const [i, piece] of pieces.entries()) {
    const { head, lines } = blocks[piece.question];
    const own = lines.slice(piece.from, piece.to);
    const count = holding(own, left - head);
    const isWhole = count === own.length;
    if (!count || (!isWhole && lines.length <= LONG)) return [column, pieces.slice(i)];
    const to = piece.from + count;
    column.push({ ...piece, to });
    if (!isWhole) return [column, [{ ...piece, from: to }, ...pieces.slice(i + 1)]];
    left -= head + sum(own) + gap;
  }
  return [column, []];
}

function twoColumns(pieces: Piece[], blocks: Block[], room: Room): { columns: Part['columns']; rest: Piece[] } {
  const [one, after] = fill(pieces, blocks, room);
  const [other, rest] = fill(after, blocks, room);
  return { columns: [one, other], rest };
}

const heightOf = (column: Piece[], blocks: Block[], gap: number) =>
  sum(column.map(({ question, from, to }) => blocks[question].head + sum(blocks[question].lines.slice(from, to)) + gap));

/** All of them in two columns as low as they can be; what does not hold is left. */
function balanced(pieces: Piece[], blocks: Block[], room: Room): ReturnType<typeof twoColumns> {
  const full = twoColumns(pieces, blocks, room);
  if (full.rest.length) return full;
  const STEPS = 100;
  for (let step = 1; step < STEPS; step++) {
    const lower = twoColumns(pieces, blocks, { ...room, height: room.height * step / STEPS });
    if (!lower.rest.length) return lower;
  }
  return full;
}

/** The sheets, each with its families in their order. A family without questions is on none. */
export function treePages(families: Block[][], room: Room): Part[][] {
  const pages: Part[][] = [];
  let left = 0;
  for (const [family, blocks] of families.entries()) {
    let pieces = blocks.map(({ lines }, question): Piece => ({ question, from: 0, to: lines.length }));
    for (let isNext = false; pieces.length;) {
      const { columns, rest } = balanced(pieces, blocks, { ...room, height: left - room.title });
      const isEmpty = !columns[0].length;
      if (isEmpty && left === room.height) throw new Error('A question is higher than a sheet');
      if (!isEmpty) {
        pages.at(-1)!.push({ family, isNext, columns });
        left -= room.title + Math.max(...columns.map((column) => heightOf(column, blocks, room.gap)));
        isNext = true;
      }
      if (rest.length) {
        pages.push([]);
        left = room.height;
      }
      pieces = rest;
    }
  }
  return pages;
}
