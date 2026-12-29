import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { fileOf, servePage } from '../../src/computer/page.ts';

test('the page only gives its own files and those of the catalogue', () => {
  const file = (address: string) => fileOf(address, 'cat', 'page');
  assert.deepEqual([file('/'), file('/assets/index-a1.js?v=2'), file('/catalogue/sets-3.json.gz')],
    [path.join('page', 'index.html'), path.join('page', 'assets/index-a1.js'), path.join('cat', 'sets-3.json.gz')]);
  for (const address of ['/../package.json', '/catalogue/../secret.json.gz', '/assets/../../x.js', '/catalogue/notes.txt', '/%2e%2e/x.js', '//etc/hosts'])
    assert.equal(file(address), null, address);
});

test('what does not come from this computer is refused', async () => {
  const server = await servePage('nowhere', 0);
  try {
    const at = server.address();
    assert.ok(at && typeof at === 'object');
    assert.equal((await fetch(`http://127.0.0.1:${at.port}/catalogue/sets-1.json.gz`)).status, 404);
    assert.equal(at.address, '127.0.0.1');
  } finally {
    server.close();
  }
});
