// Writes a grey picture as a PNG file, in 16 shades and a clear one: small, and sharp once printed.
import { crc32, deflateSync } from 'node:zlib';
import { CLEAR, type Picture } from '../model/ldraw/picture.ts';

/** Four bits a point: the first colour is clear, the others go from black to white. */
const COLOURS = 16;
const START = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function chunk(kind: string, content: Uint8Array): Buffer {
  const named = Buffer.concat([Buffer.from(kind, 'latin1'), content]);
  const [length, sum] = [Buffer.alloc(4), Buffer.alloc(4)];
  length.writeUInt32BE(content.length);
  sum.writeUInt32BE(crc32(named));
  return Buffer.concat([length, named, sum]);
}

export function pngOf({ width, height, shades }: Picture): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  // Four bits a point, colours from a list.
  header.set([4, 3, 0, 0, 0], 8);
  const row = 1 + Math.ceil(width / 2);
  const points = Buffer.alloc(row * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const shade = shades[y * width + x];
      const colour = shade === CLEAR ? 0 : 1 + Math.round(shade / 254 * (COLOURS - 2));
      points[y * row + 1 + (x >> 1)] |= x % 2 ? colour : colour << 4;
    }
  const greys = Array.from({ length: COLOURS }, (_, i) => Math.round(Math.max(0, i - 1) / (COLOURS - 2) * 254));
  const colours = Buffer.from(greys.flatMap((grey) => [grey, grey, grey]));
  return Buffer.concat([
    START, chunk('IHDR', header), chunk('PLTE', colours), chunk('tRNS', Buffer.from([0])),
    chunk('IDAT', deflateSync(points, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}
