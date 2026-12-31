// A squared mat to lay the parts on, printed on sheets of A4: each zone has a name, and each sheet a mark that a program finds on a photo.

/** A small square is a stud, in millimetres; a zone is that many studs wide. */
export const STUD = 8;
export const ZONE = 8 * STUD;
/** How many zones a sheet holds, and how many sheets a mat. */
export const ACROSS = { zones: 4, sheets: 3 };
export const DOWN = { zones: 3, sheets: 4 };
/** G to T: not the letters that cases usually have, and not I nor O, that look like figures. */
const LETTERS = 'GHJKLMNPQRST';

/** The marks 0 to 11 of the ArUco dictionary 4X4_50, four rows of four, white where there is a one. */
const MARKS = [
  0xb532, 0x0f9a, 0x332d, 0x9946, 0x549e, 0x79cd, 0x9e2e, 0xc4f2, 0xfeda, 0xcf56, 0xf991, 0x11a7,
];

export interface Sheet {
  number: number;
  /** The names of its zones, row by row. */
  zones: string[];
  /** The black squares of its mark, in a square of six by six with its black edge. */
  mark: [x: number, y: number][];
  /** On these sides, the edge is cut and laid on the next sheet. */
  isCutRight: boolean;
  isCutBelow: boolean;
  /** The sheet that covers its left margin. */
  under: number | null;
}

const upTo = (count: number): number[] => Array.from({ length: count }, (_, i) => i);

function markOf(index: number): Sheet['mark'] {
  const isWhite = (x: number, y: number) => x > 0 && x < 5 && y > 0 && y < 5 && (MARKS[index] >> (15 - ((y - 1) * 4 + x - 1))) % 2 === 1;
  return upTo(36).map((at): [number, number] => [at % 6, Math.floor(at / 6)]).filter(([x, y]) => !isWhite(x, y));
}

/** The sheets of a mat, in the order in which they are laid: from left to right, then down. */
export const matSheets = (): Sheet[] => upTo(ACROSS.sheets * DOWN.sheets).map((index) => {
  const [column, row] = [index % ACROSS.sheets, Math.floor(index / ACROSS.sheets)];
  return {
    number: index + 1,
    zones: upTo(DOWN.zones).flatMap((y) => upTo(ACROSS.zones).map((x) => `${LETTERS[column * ACROSS.zones + x]}${row * DOWN.zones + y + 1}`)),
    mark: markOf(index),
    isCutRight: column < ACROSS.sheets - 1,
    isCutBelow: row < DOWN.sheets - 1,
    under: column ? index : null,
  };
});
