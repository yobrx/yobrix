import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { Catalogue, openCatalogue, setNumber } from '../../../src/model/catalogue/catalogue.ts';
import { type CatalogueFile, MAIN_FILE, SHARDS, shardFile, shardOf } from '../../../src/model/catalogue/types.ts';
import { FILES, madeFiles, smallCatalogue } from './catalogue.kit.ts';

const lines = async (catalogue: Catalogue, set: string) => {
  const content = await catalogue.content(set) ?? [];
  return Array.from({ length: content.length / 4 }, (_, i) => {
    const [place, ...rest] = content.slice(i * 4, i * 4 + 4);
    return [catalogue.partAt(place).number, ...rest].join(' ');
  }).sort();
};

test('a set holds its parts, its figures and the sets inside it, from the first version of its list', async () => {
  const catalogue = await smallCatalogue();
  assert.deepEqual(await lines(catalogue, '10'), ['3001 4 3 0', '3024 0 2 1', '3626c 4 2 0']);
  assert.deepEqual(await lines(catalogue, '20-1'), ['3001 4 6 0', '3024 0 4 2', '3024pr1 4 5 0', '3626c 4 4 0', 'lost 0 1 0']);
});

test('the sets and the parts are found by their number', async () => {
  const catalogue = await smallCatalogue();
  assert.deepEqual(catalogue.set(' 20 '), { number: '20-1', name: 'Two houses, and more', year: 2002 });
  assert.deepEqual(catalogue.part('3024pr1'), {
    number: '3024pr1', name: 'Plate 1 x 1, with "1" Print', category: 'Plates', base: '3024', size: { length: 32, width: 16, height: 9.6 },
  });
  assert.equal(catalogue.part('3626c')?.size, null);
  assert.equal(catalogue.part('lost')?.category, 'Unknown', 'a part that a set holds is never left out');
  assert.equal(catalogue.colours.get(4)?.hex, 'C91A09');
  assert.deepEqual([catalogue.set('30'), catalogue.part('x'), await catalogue.content('99')], [null, null, null]);
  assert.deepEqual(['10', '10-2', ''].map(setNumber), ['10-1', '10-2', '']);
});

test('only the files of the sets asked for are read, and once', async () => {
  const asked: string[] = [];
  const catalogue = await smallCatalogue(asked);
  await Promise.all([catalogue.content('10'), catalogue.content('10-1')]);
  assert.deepEqual(asked, [MAIN_FILE, shardFile(shardOf('10-1'))]);
  // The main one, the links of the photos and the usual parts.
  assert.equal(madeFiles().size, SHARDS + 3);
});

test('a part has the picture of its drawing, and its prints have the same', async () => {
  const asked: string[] = [];
  const catalogue = await smallCatalogue(asked);
  const pictures = await catalogue.pictures(['3001', '3024', '3024pr1', '3626c', 'none']);
  // The plate is in two sets, in two lines of one of them: it comes first.
  assert.deepEqual([...pictures.values()], ['QlJJQ0s=', 'UExBVEU=', 'UExBVEU='].map((bytes) => `data:image/png;base64,${bytes}`));
  assert.deepEqual([...pictures.keys()], ['3001', '3024', '3024pr1']);
  assert.deepEqual(asked, [MAIN_FILE, 'pictures-0.json.gz']);
});

test('a file that could not be read is asked again', async () => {
  let isDown = true;
  const main = madeFiles().get(MAIN_FILE) as CatalogueFile;
  const catalogue = new Catalogue(main, async (name) => {
    if (isDown) throw new Error('no network');
    return new Uint8Array(gzipSync(JSON.stringify(madeFiles().get(name))));
  });
  await assert.rejects(catalogue.content('10'), /no network/);
  isDown = false;
  assert.equal((await catalogue.content('10'))?.length, 12);
});

test('a catalogue made another way, or from a file that changed, is refused', async () => {
  const old = { ...madeFiles().get(MAIN_FILE), format: 0 };
  await assert.rejects(openCatalogue(async () => new Uint8Array(gzipSync(JSON.stringify(old)))), /made again/);
  assert.throws(() => madeFiles({ ...FILES, colors: 'id,label\n1,Red\n' }), /colors: no column name, rgb/);
  assert.throws(() => madeFiles({ ...FILES, part_categories: 'id,name\n11,Bricks\n' }), /category 14 of 3024/);
});

test('a set is found by its number or by the words of its name', async () => {
  const catalogue = await smallCatalogue();
  const found = (said: string, most = 5) => catalogue.findSets(said, most).map(({ number }) => number);
  assert.deepEqual([found('10'), found('house'), found('HOUSES two'), found('house', 1), found(' '), found('nothing')],
    [['10-1'], ['20-1', '10-1'], ['20-1'], ['20-1'], [], []]);
});
