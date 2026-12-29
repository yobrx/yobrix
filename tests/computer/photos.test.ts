import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { sayIn } from '../../src/i18n/words.ts';
import { servePage } from '../../src/computer/page.ts';
import { getPhotos, linksIn, missingIn } from '../../src/computer/photos.ts';

let folder = '';
beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), 'yobrix-photos-'));
  mkdirSync(path.join(folder, 'parts'));
  writeFileSync(path.join(folder, 'parts/here.jpg'), 'here');
});
afterEach(() => rmSync(folder, { recursive: true }));

/** A Rebrickable that says so for each photo: 200 when nothing is said. */
const rebrickable = (says: Record<string, number> = {}) => {
  const asked: string[] = [];
  const ask = (async (address: string) => {
    asked.push(address);
    const status = says[path.basename(address)] ?? 200;
    return new Response(status === 200 ? 'photo' : '', { status, headers: { 'content-type': 'image/jpeg' } });
  }) as typeof fetch;
  return { asked, ask };
};

test('only the photos that are not here are asked for, at Rebrickable, and kept whole', async () => {
  const { asked, ask } = rebrickable({ 'gone.jpg': 404 });
  const links = ['parts/here.jpg', 'parts/a/new.jpg', 'parts/gone.jpg'];
  await getPhotos(folder, links, ask);
  assert.deepEqual(asked, ['https://cdn.rebrickable.com/media/parts/a/new.jpg', 'https://cdn.rebrickable.com/media/parts/gone.jpg']);
  assert.equal(readFileSync(path.join(folder, 'parts/a/new.jpg'), 'utf8'), 'photo');
  assert.deepEqual(readdirSync(path.join(folder, 'parts/a')), ['new.jpg']);
  assert.deepEqual(missingIn(folder, links), ['parts/gone.jpg']);
});

test('a refusal stops it, and what came before stays', async () => {
  const { asked, ask } = rebrickable({ 'p4.jpg': 429 });
  await assert.rejects(getPhotos(folder, Array.from({ length: 12 }, (_, i) => `parts/p${i}.jpg`), ask), /429/);
  assert.equal(asked.length, 8);
  assert.deepEqual(missingIn(folder, ['parts/p0.jpg', 'parts/p3.jpg', 'parts/p4.jpg']), ['parts/p4.jpg']);
});

test('only links of photos are taken', () => {
  assert.deepEqual(linksIn('["parts/a.jpg"]'), ['parts/a.jpg']);
  for (const text of ['["parts/../../a.jpg"]', '["https://elsewhere.example/a.jpg"]', '[1]', '{}', 'null', 'no']) assert.equal(linksIn(text), null, text);
});

test('the page shows the photos that are here, and is told which are not', async () => {
  const server = await servePage({ catalogue: 'nowhere', photos: folder, say: sayIn('en') }, 0);
  try {
    const at = server.address();
    assert.ok(at && typeof at === 'object');
    const home = `http://127.0.0.1:${at.port}`;
    const photo = await fetch(`${home}/photos/parts/here.jpg`);
    assert.deepEqual([photo.headers.get('content-type'), await photo.text()], ['image/jpeg', 'here']);
    assert.equal((await fetch(`${home}/photos/parts/new.jpg`)).status, 404);
    const tell = (body: string, headers = {}) => fetch(`${home}/photos`, { method: 'POST', body, headers });
    assert.deepEqual(await (await tell('["parts/here.jpg","parts/new.jpg"]')).json(), ['parts/new.jpg']);
    assert.equal((await tell('["../a.jpg"]')).status, 400);
    assert.equal((await tell('[]', { origin: 'https://elsewhere.example' })).status, 404);
  } finally {
    server.close();
  }
});
