import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Container } from '../../../src/model/containers/containers.ts';
import { contentsOf } from '../../../src/model/print/contents.ts';
import { inPictures } from '../../../src/model/print/in-pictures.ts';
import { all, bag, crate, now, plan } from './print.kit.ts';

const contents = contentsOf(plan, { rules: [] }, now, all);
const told = (containers: Container[], withVariants = false) =>
  inPictures(contents, plan, containers, withVariants).map(({ filled: { cell }, tiles, carried }) => {
    const boxes = carried.map(({ container, unit }) => ` + ${container.id} ${unit}`).join('');
    return `${cell.container} ${cell.unit}.${cell.cell}: ${tiles.map(({ number }) => number)}${boxes}`;
  });

test('each place has every part, what there is the most of to sort now first, and one picture for the variants', () => {
  const places = told([crate, bag]);
  assert.equal(places.find((one) => one.startsWith('case 1.1')), 'case 1.1: 3023,3024,4032');
  assert.ok(places.find((one) => one.startsWith('bag 1.1'))?.startsWith('bag 1.1: 3001'));
  assert.ok(!places.some((one) => one.includes('3001pr1')));
  assert.ok(told([crate, bag], true).some((one) => one.includes('3001pr1')));
});

test('a box says which ones it holds, and is there even without a part, where its code puts it', () => {
  const packed = { ...crate, unitCodes: { 1: '3' }, packedIn: { 1: { container: 'bag', unit: 2 } } };
  const places = told([packed, { ...bag, unitCodes: { 1: '4', 2: '1' } }]);
  assert.equal(places[0], 'bag 2.1:  + case 1');
  assert.ok(places[1].startsWith('bag 1.1'));
});
