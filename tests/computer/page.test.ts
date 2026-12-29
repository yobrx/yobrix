import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { type Server, request } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { sayIn } from '../../src/i18n/words.ts';
import { newProject, writeProject } from '../../src/model/project/project.ts';
import { fileOf, servePage } from '../../src/computer/page.ts';

test('the page only gives its own files and those of the catalogue', () => {
  const file = (address: string) => fileOf(address, { catalogue: 'cat', photos: 'photos' }, 'page');
  assert.deepEqual([file('/'), file('/assets/index-a1.js?v=2'), file('/catalogue/sets-3.json.gz')],
    [path.join('page', 'index.html'), path.join('page', 'assets/index-a1.js'), path.join('cat', 'sets-3.json.gz')]);
  for (const address of ['/../package.json', '/catalogue/../secret.json.gz', '/assets/../../x.js', '/catalogue/notes.txt', '/%2e%2e/x.js', '//etc/hosts'])
    assert.equal(file(address), null, address);
});

const folder = mkdtempSync(path.join(tmpdir(), 'yobrix-page-'));
after(() => rmSync(folder, { recursive: true }));
const say = sayIn('en');
const portOf = (server: Server): number => {
  const at = server.address();
  assert.ok(at && typeof at === 'object');
  assert.equal(at.address, '127.0.0.1');
  return at.port;
};
/** As a program that says what it likes of itself. */
const statusFor = (port: number, headers: Record<string, string>, method = 'GET') => new Promise((done, fail) => {
  request({ port, host: '127.0.0.1', path: '/project', method, headers }, ({ statusCode }) => done(statusCode)).on('error', fail).end('{}');
});

test('without a project, the page has none to give', async () => {
  const server = await servePage({ catalogue: 'nowhere', photos: 'nowhere', say }, 0);
  try {
    const at = `http://127.0.0.1:${portOf(server)}`;
    assert.deepEqual([(await fetch(`${at}/catalogue/sets-1.json.gz`)).status, (await fetch(`${at}/project`)).status], [404, 404]);
    assert.equal((await fetch(`${at}/project`, { method: 'PUT', body: '{}' })).status, 405);
  } finally {
    server.close();
  }
});

test('the page and another program write the same file, and neither loses what the other did', async () => {
  const file = path.join(folder, 'mine.yobrix.json');
  const [first, mine, theirs] = ['First', 'Mine', 'Theirs'].map((name) => writeProject(newProject(name)));
  writeFileSync(file, first);
  const server = await servePage({ catalogue: 'nowhere', photos: 'nowhere', project: file, say }, 0);
  try {
    const port = portOf(server);
    const at = `http://127.0.0.1:${port}/project`;
    const got = await fetch(at);
    const version = got.headers.get('etag')!;
    assert.equal(await got.text(), first);
    assert.equal((await fetch(at, { headers: { 'if-none-match': version } })).status, 304);
    const put = (body: string, known: string) => fetch(at, { method: 'PUT', body, headers: { 'if-match': known } });
    const next = await put(mine, version);
    assert.deepEqual([next.status, readFileSync(file, 'utf8')], [204, mine]);
    writeFileSync(file, theirs);
    assert.equal((await put(mine, next.headers.get('etag')!)).status, 412);
    assert.equal((await put('{"yobrix":1}', next.headers.get('etag')!)).status, 400);
    assert.equal((await fetch(at, { method: 'PUT', body: mine })).status, 412);
    assert.equal(readFileSync(file, 'utf8'), theirs);
    assert.deepEqual(readdirSync(folder), ['mine.yobrix.json']);
    assert.equal(await statusFor(port, { host: 'elsewhere.example' }), 404);
    assert.equal(await statusFor(port, { origin: 'https://elsewhere.example' }, 'PUT'), 404);
    assert.equal(await statusFor(port, { host: `localhost:${port}`, origin: `http://localhost:${port}` }), 200);
  } finally {
    server.close();
  }
});
