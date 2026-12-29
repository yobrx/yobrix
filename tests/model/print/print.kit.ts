// A small project for the tests of what is printed: a case of four cells, two of which are one, and two bags.
import type { PartTotal } from '../../../src/model/parts/parts.ts';
import type { Cell, Plan } from '../../../src/model/plan/types.ts';
import type { Container } from '../../../src/model/containers/containers.ts';
import { box, item, piece, size } from '../plan/plan.kit.ts';

export const crate: Container = {
  ...box('case', 1, 0.2, 4, size(50, 40, 30)), layout: '2 / 2', removable: true, joined: ['1.1'], top: { length: 110, width: 90, height: 35 },
  unitCodes: { 1: 'A' }, unitNames: { 1: 'A · Plates' }, cellCodes: { 1.1: 'A1', 1.3: 'A3' }, cellNames: { 1.1: 'A1 · Small plates' },
  marks: { 1: { colour: 'blue', symbol: 'plate' } },
};
export const bag = box('bag', 2, 5);

const cell = (container: string, unit: number, at: number, span: number, ...items: Cell['items']): Cell =>
  ({ container, unit, cell: at, span, capacity: 1, inside: null, used: 0, items });

const summary = (container: string) => ({ container, cells: 1, cellsUsed: 1, capacity: 1, used: 1 });

/** As a plan is made: the cells are not in the order of the boxes. */
export const plan: Plan = {
  cells: [
    cell('bag', 1, 1, 1, item('Bricks', piece('3001', 4, 0.01), piece('3001pr1', 1, 0.01, { base: '3001' }))),
    cell('case', 1, 3, 1, item('Tiles', piece('3070b', 6, 0.001))),
    cell('case', 1, 1, 2, item('Plates', piece('3024', 9, 0.001), piece('3023', 20, 0.001))),
    cell('case', 1, 4, 1),
    cell('bag', 2, 1, 1),
  ],
  containers: ['case', 'bag'].map(summary),
  needed: 1, capacity: 1, unplaced: [item('Panels', piece('4215', 2, 1))], unplacedLitres: 1, split: [], overflows: [], figures: null, small: null, toBuy: [],
};

export const part = (number: string, category: string, quantity: number, base = number): PartTotal =>
  ({ number, name: `Part ${number}`, category, base, quantity, size: null, colours: new Map() });

export const now = [
  part('3001', 'Bricks', 4), part('3001pr1', 'Bricks', 1, '3001'), part('3070b', 'Tiles', 6), part('3024', 'Plates', 9), part('3023', 'Plates', 20),
  part('4215', 'Panels', 2), part('soft', 'Tiles', 3),
];
/** With what the sets that stay built hold. */
export const all = [
  ...now.map((one) => (one.number === '3024' ? { ...one, quantity: 12 } : one)),
  part('3001pr2', 'Bricks', 2, '3001'), part('rock', 'Rocks', 1), part('stick', 'Stickers', 1), part('4032', 'Plates', 5), part('head', 'Minifig Heads', 7),
];
