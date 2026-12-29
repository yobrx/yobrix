// Where the cells are in a unit, as one sees them from above: "6 / 6 / 2 . . 2" is two rows of six, then two cells, two holes and two cells.
const LONGEST = 40;

export interface Spot {
  /** From 1. */
  row: number;
  column: number;
}

/** The place of each cell, from left to right and row by row; null when the text does not say it for exactly this many cells. */
export function spotsIn(layout: string, cells: number): Spot[] | null {
  if (!/^[\d\s./]+$/.test(layout)) return null;
  const rows = layout.split('/');
  if (rows.length > LONGEST) return null;
  const spots: Spot[] = [];
  for (const [i, line] of rows.entries()) {
    let column = 0;
    for (const word of line.match(/\d+|\./g) ?? []) {
      const count = word === '.' ? 1 : Number(word);
      if (column + count > LONGEST) return null;
      if (word !== '.') for (let n = 1; n <= count; n++) spots.push({ row: i + 1, column: column + n });
      column += count;
    }
  }
  return spots.length === cells ? spots : null;
}
