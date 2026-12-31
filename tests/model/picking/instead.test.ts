// What takes the place of a part: only what is left, the nearest first.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openCatalogue } from '../../../src/model/catalogue/catalogue.ts';
import { insteadsFrom } from '../../../src/model/picking/instead.ts';
import type { Need } from '../../../src/model/picking/needs.ts';
import { notOwned } from '../../../src/model/parts/parts.ts';
import { gzipSync } from 'node:zlib';
import { FILES, madeFiles } from '../catalogue/catalogue.kit.ts';

const files = madeFiles({
  ...FILES,
  colors: 'id,name,rgb,is_trans\n0,Black,05131D,False\n4,Red,C91A09,False\n320,Dark Red,720E0F,False\n36,Trans-Red,C91A09,True\n1,Blue,0055BF,False\n',
  parts: `${FILES.parts}3003,Brick 2 x 2,11,Plastic\n3005,Brick 1 x 1,11,Plastic\n3004,Brick 1 x 2,11,Plastic\n3002,Brick 2 x 3,11,Plastic\nold,Brick 2 x 4 old,11,Plastic\n`,
  part_relationships: `${FILES.part_relationships}A,old,3001\nR,3003,3001\n`,
});
const catalogue = await openCatalogue(async (name) => new Uint8Array(gzipSync(JSON.stringify(files.get(name)))));
const alike = await catalogue.alike();
const own = (number: string, colours: [number, number][]) => ({ ...notOwned(catalogue.part(number)!), colours: new Map(colours) });
const told = (owned: ReturnType<typeof own>[], need: Need, needs = [need]) =>
  insteadsFrom(catalogue, owned, needs, alike)(need).map(({ number, colour, each, left, why }) => `${each} × ${number} ${colour} of ${left}: ${why}`);
const brick: Need = { number: '3001', colour: 4, quantity: 1 };

test('another mould comes first, then small ones, then the same in the nearest colours, never one that one sees through', () => {
  assert.deepEqual(told([own('old', [[4, 1]]), own('3003', [[4, 9]]), own('3001', [[4, 1], [1, 5], [320, 1], [36, 9]])], brick),
    ['1 × old 4 of 1: mould', '2 × 3003 4 of 9: several', '1 × 3001 320 of 1: colour', '1 × 3001 1 of 5: colour']);
});

test('what the model needs itself is not proposed, and small ones only when they cover it', () => {
  const owned = [own('3003', [[4, 3]]), own('3005', [[4, 99]]), own('3002', [[4, 99]])];
  assert.deepEqual(told(owned, brick), ['2 × 3003 4 of 3: several']);
  assert.deepEqual(told(owned, brick, [brick, { number: '3003', colour: 4, quantity: 2 }]), []);
});

test('a print gives way to its plain part, and the other way round', () => {
  assert.deepEqual(told([own('3024', [[4, 2]])], { number: '3024pr1', colour: 4, quantity: 1 }), ['1 × 3024 4 of 2: plain']);
  assert.deepEqual(told([own('3024pr1', [[0, 2]])], { number: '3024', colour: 0, quantity: 1 }), ['1 × 3024pr1 0 of 2: print']);
});

test('a catalogue made before knows no other mould, and still answers', async () => {
  const before = await openCatalogue(async (name) => {
    if (name === 'alike.json.gz') throw new Error('404');
    return new Uint8Array(gzipSync(JSON.stringify(files.get(name))));
  });
  assert.equal((await before.alike()).size, 0);
});
