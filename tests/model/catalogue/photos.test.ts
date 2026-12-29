import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isPhoto, photoOf, photosIn } from '../../../src/model/catalogue/photos.ts';
import { FILES, madeFiles } from './catalogue.kit.ts';

const FROM = 'https://cdn.rebrickable.com/media/';
const HEAD = 'part_num,color_id,img_url\n';

test('the photos are kept by part and by colour, once each, and only those of Rebrickable', () => {
  const lines = [
    `3001,4,${FROM}parts/elements/300121.jpg`, `3001,4,${FROM}parts/elements/other.jpg`, `3001,0,${FROM}parts/ldraw/0/3001.png`,
    '3024,0,', '3024,4,https://elsewhere.example/parts/3024.jpg', `3024,1,${FROM}parts/../../secret.jpg`,
  ];
  assert.deepEqual(photosIn(HEAD + lines.join('\n')), { 3001: [4, 'parts/elements/300121.jpg', 0, 'parts/ldraw/0/3001.png'] });
});

test('nothing but the link of a photo can name a file', () => {
  assert.ok(isPhoto('parts/photos/1/48379c01-1-839cbcec.jpg'));
  for (const link of ['parts/../x.jpg', '/parts/x.jpg', 'parts//x.jpg', 'parts/.x.jpg', 'parts/x.html', 'sets/x.jpg', 'parts\\x.jpg', 'parts/x.jpg?a', ''])
    assert.equal(isPhoto(link), false, link);
});

test('a neutral colour that one has comes first, then the one there is the most of, then any', () => {
  const photos = { 3001: [4, 'red', 1, 'blue', 0, 'black', 71, 'grey'], 3024: [4, 'red', 1, 'blue'] };
  const photo = (number: string, ...colours: [number, number][]) => photoOf(photos, { number, colours: new Map(colours) });
  assert.equal(photo('3001', [4, 90], [0, 1]), 'black');
  assert.equal(photo('3001', [4, 2], [1, 5]), 'blue');
  assert.equal(photo('3001', [25, 5]), 'grey');
  assert.equal(photo('3024', [25, 5]), 'red');
  assert.equal(photo('lost', [0, 1]), null);
});

test('the catalogue has a file of its own for them', () => {
  const files = { ...FILES, inventory_parts: `inventory_id,part_num,color_id,quantity,is_spare,img_url\n1,3001,4,3,False,${FROM}parts/a.jpg\n` };
  assert.deepEqual(madeFiles(files).get('photos.json.gz'), { 3001: [4, 'parts/a.jpg'] });
});
