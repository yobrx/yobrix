import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Measurer } from '../../../src/model/ldraw/bounds.ts';

const PLAIN = '1 0 0 0 1 0 0 0 1';
const EIGHTH = `${Math.SQRT1_2} 0 ${Math.SQRT1_2} 0 1 0 ${-Math.SQRT1_2} 0 ${Math.SQRT1_2}`;
const files: Record<string, string> = {
  'p/square.dat': '0 A square\n4 16 -10 0 -10 10 0 -10 10 0 10 -10 0 10\r\n2 24 0 0 0 900 900 900',
  'p/triangle.dat': '3 16 0 0 0 0 20 0 5 0 0',
  'parts/flat.dat': `1 16 0 5 0 ${PLAIN} square.dat\n1 16 100 5 0 ${PLAIN} 48\\Square.DAT`,
  'parts/turned.dat': `1 16 0 0 0 ${EIGHTH} square.dat`,
  'parts/quarter.dat': `1 16 0 0 0 0 0 1 0 1 0 -1 0 0 flat.dat\n1 16 0 0 0 ${PLAIN} triangle.dat`,
  'parts/loop.dat': `1 16 0 0 0 ${PLAIN} loop.dat\n1 16 0 0 0 ${PLAIN} triangle.dat`,
  'parts/empty.dat': '0 Nothing',
};
const measurer = new Measurer((file) => files[file]);
const measure = (name: string) => measurer.measure(`parts/${name}.dat`)?.map((one) => Math.round(one * 1000) / 1000);

test('a part is measured in millimetres, with the drawings it is made of', () => {
  assert.deepEqual(measure('flat'), [48, 8, 0]);
  assert.deepEqual(measure('quarter'), [48, 8, 8]);
});
test('a drawing turned by an eighth is measured by its points, not by its box', () => assert.deepEqual(measure('turned'), [11.314, 11.314, 0]));
test('a drawing that holds itself does not turn for ever', () => assert.deepEqual(measure('loop'), [8, 2, 0]));
test('without a drawing, there is no measure', () => assert.deepEqual([measure('empty'), measure('none')], [undefined, undefined]));
