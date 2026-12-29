import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inflateSync } from 'node:zlib';
import { pngOf } from '../../src/computer/png.ts';
import { CLEAR } from '../../src/model/ldraw/picture.ts';

test('a picture is written with its size, and each point keeps its shade', () => {
  const png = pngOf({ width: 3, height: 2, shades: new Uint8Array([0, 254, CLEAR, 127, CLEAR, 0]) });
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [3, 2]);
  const at = png.indexOf('IDAT');
  const points = inflateSync(png.subarray(at + 4, at + 4 + png.readUInt32BE(at - 4)));
  // Each row starts by how it is packed; the first colour is the clear one, then from black to white.
  assert.deepEqual([...points], [0, 0x1f, 0x00, 0, 0x80, 0x10]);
});
