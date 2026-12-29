// Reads what a cell keeps: see `plan/held.ts`.
import type { HeldCell } from '../plan/held.ts';
import type { Reader } from './reader.ts';

export function heldCellOf(reader: Reader): HeldCell {
  const parts = reader.inner('parts');
  const held: HeldCell = {
    container: reader.text('container'),
    unit: reader.whole('unit', 1, 1000),
    cell: reader.whole('cell', 1, 500),
    span: reader.has('span') ? reader.whole('span', 1, 500) : 1,
    parts: Object.fromEntries(parts.names().map((part) => [part, parts.whole(part, 0, 1_000_000)])),
  };
  if (reader.truth('isDone')) held.isDone = true;
  return held;
}
