// Reads files out of a zip, one at a time: the library of LDraw has some 60 000 in 150 MB.
import { inflateRawSync } from 'node:zlib';

const END = 0x06054b50;
const ENTRY = 0x02014b50;
/** What follows the end may be a comment of that length at most. */
const COMMENT = 0xffff;

interface Entry {
  method: number;
  packed: number;
  at: number;
}

function endOf(zip: Buffer): number {
  for (let at = zip.length - 22; at >= Math.max(0, zip.length - 22 - COMMENT); at--) if (zip.readUInt32LE(at) === END) return at;
  throw new Error('this is not a zip, or it is cut short');
}

/** `rename`: under which name a file is asked for; undefined for those to leave out. */
export function openZip(zip: Buffer, rename: (name: string) => string | undefined): Map<string, () => string> {
  const end = endOf(zip);
  const files = new Map<string, () => string>();
  let at = zip.readUInt32LE(end + 16);
  for (let left = zip.readUInt16LE(end + 10); left > 0; left--) {
    if (zip.readUInt32LE(at) !== ENTRY) throw new Error('the list of this zip cannot be read');
    const [name, extra, comment] = [28, 30, 32].map((place) => zip.readUInt16LE(at + place));
    const file = rename(zip.toString('utf8', at + 46, at + 46 + name));
    const entry = { method: zip.readUInt16LE(at + 10), packed: zip.readUInt32LE(at + 20), at: zip.readUInt32LE(at + 42) };
    if (file) files.set(file, () => textOf(zip, entry));
    at += 46 + name + extra + comment;
  }
  return files;
}

function textOf(zip: Buffer, { method, packed, at }: Entry): string {
  const start = at + 30 + zip.readUInt16LE(at + 26) + zip.readUInt16LE(at + 28);
  const bytes = zip.subarray(start, start + packed);
  if (method === 0) return bytes.toString('utf8');
  if (method === 8) return inflateRawSync(bytes).toString('utf8');
  throw new Error(`a file of this zip is packed in a way that is not known: ${method}`);
}
