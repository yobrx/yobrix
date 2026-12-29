// Puts labels on sheets, in their order: the next one goes on the right as long as it holds, else on a new row, else on a new sheet.
import type { Area } from './faces.ts';

/** Two sums of the same millimetres are not always equal to the last digit. */
const EPSILON = 0.01;

export interface Laid<T> {
  label: T;
  /** Millimetres, from the corner of the paper without its margins. */
  x: number;
  y: number;
}

export interface Sheet<T> {
  laid: Laid<T>[];
  /** Its only label is larger than the paper: the sheet has the size of the label. */
  isTooLarge: boolean;
}

export const holdsIn = (label: Area, sheet: Area): boolean =>
  label.width <= sheet.width + EPSILON && label.height <= sheet.height + EPSILON;

/** `room`: the paper without its margins. */
export function packed<T>(labels: T[], sizeOf: (label: T) => Area, room: Area): Sheet<T>[] {
  const sheets: Sheet<T>[] = [];
  let current: Sheet<T> | null = null;
  let [x, y, row] = [0, 0, 0];
  for (const label of labels) {
    const size = sizeOf(label);
    if (!holdsIn(size, room)) {
      sheets.push({ laid: [{ label, x: 0, y: 0 }], isTooLarge: true });
      current = null;
      continue;
    }
    if (x + size.width > room.width + EPSILON) [x, y, row] = [0, y + row, 0];
    if (!current || y + size.height > room.height + EPSILON) {
      current = { laid: [], isTooLarge: false };
      sheets.push(current);
      [x, y, row] = [0, 0, 0];
    }
    current.laid.push({ label, x, y });
    x += size.width;
    row = Math.max(row, size.height);
  }
  return sheets;
}
