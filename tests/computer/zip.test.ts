import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openZip } from '../../src/computer/zip.ts';
import { zipOf } from './zip.kit.ts';

test('the files that are asked for are read, packed or not', () => {
  for (const isPacked of [true, false]) {
    const files = openZip(zipOf({ 'A/one.dat': 'é'.repeat(99), 'two.txt': 'no' }, isPacked), (name) => (name.endsWith('.dat') ? name.toLowerCase() : undefined));
    assert.deepEqual([...files.keys()], ['a/one.dat']);
    assert.equal(files.get('a/one.dat')?.(), 'é'.repeat(99));
  }
});

test('what is no zip is refused', () => assert.throws(() => openZip(Buffer.alloc(40), String), /not a zip/));
