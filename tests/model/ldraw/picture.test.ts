import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLEAR, type Picture, pictureOf } from '../../../src/model/ldraw/picture.ts';
import { Shaper } from '../../../src/model/ldraw/shapes.ts';

const PLAIN = '1 0 0 0 1 0 0 0 1';
const files: Record<string, string> = {
  'p/square.dat': '4 16 -10 0 -10 10 0 -10 10 0 10 -10 0 10\n2 24 -10 0 -10 10 0 -10',
  'parts/tile.dat': `0 A tile\n1 16 0 5 0 ${PLAIN} 48\\Square.DAT`,
  // The same, on its side, in a drawing of a drawing.
  'parts/wall.dat': '1 16 0 0 0 1 0 0 0 0 -1 0 1 0 tile.dat',
  'parts/edge.dat': '2 24 0 0 0 10 0 0',
  'parts/loop.dat': `1 16 0 0 0 ${PLAIN} loop.dat\n3 16 0 0 0 0 20 0 5 0 0`,
};
const shaper = new Shaper((file) => files[file]);
const picture = (name: string) => pictureOf(shaper.shapesOf(`parts/${name}.dat`), 40);

test('the faces and the edges of all the drawings are gathered, moved and turned', () => {
  const { faces, edges } = shaper.shapesOf('parts/tile.dat');
  assert.deepEqual([faces.length, edges], [18, [-10, 5, -10, 10, 5, -10]]);
  assert.deepEqual(shaper.shapesOf('parts/wall.dat').edges, [-10, 10, 5, 10, 10, 5]);
  assert.equal(shaper.shapesOf('parts/loop.dat').faces.length % 9, 0);
});

test('a part is drawn from above, light on its top and dark on its sides', () => {
  const [tile, wall] = [picture('tile')!, picture('wall')!];
  assert.ok(tile.width >= 38 && tile.width <= 42, `${tile.width}`);
  assert.ok(tile.height < tile.width);
  const middle = ({ width, height, shades }: Picture) => shades[Math.floor(height / 2) * width + Math.floor(width / 2)];
  assert.equal(tile.shades[0], CLEAR);
  assert.ok(middle(tile) > middle(wall), `${middle(tile)} is lighter than ${middle(wall)}`);
});

test('without a face, there is nothing to draw', () => assert.equal(picture('edge') ?? picture('none'), null));
