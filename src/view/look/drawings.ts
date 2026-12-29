// What is drawn on a button, sixteen wide, and on a box, forty-eight wide.
import type { SYMBOLS } from '../../model/containers/marks.ts';

export const ICONS = {
  open: 'M2 13V3h4l1.5 2H13v2.5M2 13l2.2-5.5h10.6L12.6 13Z',
  save: 'M2.5 2.5h9l2 2v9h-11ZM5 2.5v3.4h5V2.5M4.8 13.5V9.4h6.4v4.1',
  undo: 'M6 2.5 2.5 6 6 9.5M3 6h6.5a4 4 0 0 1 0 8H6',
  redo: 'M10 2.5 13.5 6 10 9.5M13 6H6.5a4 4 0 0 0 0 8H10',
  plus: 'M8 3v10M3 8h10',
  search: 'M11.5 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM10.3 10.3 14 14',
  close: 'M4 4l8 8M12 4l-8 8',
  up: 'M8 13V3M4 7l4-4 4 4',
  down: 'M8 3v10M4 9l4 4 4-4',
  fold: 'M3.5 6 8 10.5 12.5 6',
  unfold: 'M3.5 10 8 5.5 12.5 10',
  check: 'M2.8 8.6l3.4 3.4 7-8',
  box: 'M2.5 5 8 2.2 13.5 5v6.5L8 14.2 2.5 11.5ZM2.5 5 8 7.8 13.5 5M8 7.8v6.4',
  set: 'M2 6.5h12V13H2ZM4 6.5V4h2.5v2.5M9.5 6.5V4H12v2.5',
  anew: 'M13 8a5 5 0 1 1-1.6-3.7M13 2v3h-3',
  copy: 'M5.5 5.5h8v8h-8ZM10.5 5.5v-3h-8v8h3',
  print: 'M4.5 6V2.5h7V6M4.5 11.5h-2V6h11v5.5h-2M4.5 9.5h7v4h-7Z',
  remove: 'M2.5 4h11M6 4V2.2h4V4M4 4l.7 9.8h6.6L12 4M6.6 6.6v4.6M9.4 6.6v4.6',
} as const;

const GEAR = 'M43.6 20 43.6 28 37.3 28.4 36.5 30.2 40.7 35.1 35.1 40.7 30.3 36.5 28.5 37.3 28 43.6 20 43.6 19.6 37.3 17.8 36.5 12.9 40.7 7.3 35.1 '
  + '11.5 30.3 10.7 28.5 4.4 28 4.4 20 10.7 19.6 11.5 17.8 7.3 12.9 12.9 7.3 17.7 11.5 19.5 10.7 20 4.4 28 4.4 28.4 10.7 30.2 11.5 35.1 7.3 40.7 '
  + '12.9 36.5 17.7 37.3 19.5ZM24 17a7 7 0 1 0 .01 0Z';
export const SYMBOL_DRAWINGS: Record<typeof SYMBOLS[number], string> = {
  plate: 'M8 19h9v4h3v-4h9v4h3v-4h9v4h3v9H4v-9h4Z',
  brick: 'M10 9h10v5h8V9h10v5h4v26H6V14h4Z',
  slope: 'M8 8h10v5h3L43 34v6H5V13h3Z',
  gear: GEAR,
  leaf: 'M8 40C4 18 18 6 42 6 44 30 30 42 13 36L30 18 10 41Z',
  wheel: 'M24 4a20 20 0 1 0 .01 0ZM24 14a10 10 0 1 1-.01 0ZM24 20a4 4 0 1 0 .01 0Z',
  head: 'M17 3h14v5h5q4 0 4 5v25q0 6-6 6H14q-6 0-6-6V13q0-5 4-5h5ZM17 19a2.6 2.6 0 1 0 .01 0ZM31 19a2.6 2.6 0 1 0 .01 0ZM15 29q9 11 18 0l-2-2q-7 8-14 0Z',
  star: 'M24 4 29.3 17.7 44 18.5 32.6 27.8 36.3 42 24 34 11.7 42 15.4 27.8 4 18.5 18.7 17.7Z',
  heart: 'M24 42C8 30 4 22 4 16a10 10 0 0 1 20-3 10 10 0 0 1 20 3c0 6-4 14-20 26Z',
};
