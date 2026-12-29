import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Container } from '../../../src/model/containers/containers.ts';
import { boxLabels } from '../../../src/model/print/box-labels.ts';
import { contentsOf } from '../../../src/model/print/contents.ts';
import { all, bag, crate, now, plan } from './print.kit.ts';

const { filled } = contentsOf(plan, { rules: [] }, now, all);
const told = (containers: Container[], withCells = false) =>
  boxLabels(filled, containers, withCells).map(({ container, unit, filled: own }) => `${container.id} ${unit}${own ? `.${own.cell.cell}` : ''}`);

test('each box that holds something has one label, in the order of the codes, and an empty one has none', () => {
  const lone = { ...bag, id: 'lone' };
  assert.deepEqual(told([crate, { ...bag, unitCodes: { 1: '2' } }, lone]), ['bag 1', 'case 1']);
});

test('the cells come after the boxes, when they are wanted, and a plain box has none', () => {
  assert.deepEqual(told([crate, bag], true), ['case 1', 'bag 1', 'case 1.1', 'case 1.3']);
});

test('a box that only holds other boxes has its label', () => {
  const packed = { ...crate, packedIn: { 1: { container: 'bag', unit: 2 } } };
  assert.deepEqual(told([packed, bag]), ['case 1', 'bag 1', 'bag 2']);
});
