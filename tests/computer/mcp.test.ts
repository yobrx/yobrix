import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { after, test } from 'node:test';
import { type Message, serveAssistant } from '../../src/computer/mcp.ts';
import { Workbench } from '../../src/computer/workbench.ts';
import { sayIn } from '../../src/i18n/words.ts';
import { newProject, readProject, writeProject } from '../../src/model/project/project.ts';
import { smallCatalogue } from '../model/catalogue/catalogue.kit.ts';

const folder = mkdtempSync(path.join(tmpdir(), 'yobrix-mcp-'));
after(() => rmSync(folder, { recursive: true }));
const file = path.join(folder, 'mine.yobrix.json');
const setsIn = () => readProject(readFileSync(file, 'utf8')).sets.map(({ number }) => number);
const catalogue = await smallCatalogue();
const benchOf = (mayWrite: boolean) => {
  writeFileSync(file, writeProject(newProject('Mine')));
  return new Workbench({ file, catalogue, say: sayIn('en'), mayWrite });
};

interface Answer {
  id: number;
  result?: { [name: string]: unknown; tools?: { name: string; description: string }[]; content?: { text: string }[]; isError?: boolean };
  error?: { code: number };
}
/** What is answered to these lines, in their order. */
async function talk(bench: Workbench, ...lines: (Partial<Message> | string)[]): Promise<Answer[]> {
  const said: Answer[] = [];
  const input = Readable.from(lines.map((line) => `${typeof line === 'string' ? line : JSON.stringify({ jsonrpc: '2.0', ...line })}\n`));
  await serveAssistant(bench, input, (line) => said.push(JSON.parse(line) as Answer));
  return said;
}
const call = (id: number, name: string, asked: object = {}): Partial<Message> => ({ id, method: 'tools/call', params: { name, arguments: asked } });
const toldIn = ({ result }: Answer) => JSON.parse(result!.content![0].text) as Record<string, unknown>;

test('an assistant is greeted, and finds the tools', async () => {
  const [hello, list, pong] = await talk(benchOf(true),
    { id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }, { method: 'notifications/initialized' },
    { id: 2, method: 'tools/list' }, { id: 3, method: 'ping' });
  assert.equal(hello.result?.protocolVersion, '2025-06-18');
  assert.ok(list.result?.tools?.some(({ name }) => name === 'undo'));
  assert.deepEqual(pong, { jsonrpc: '2.0', id: 3, result: {} });
});

test('a request that says its version itself is answered without a greeting', async () => {
  const _meta = { 'io.modelcontextprotocol/protocolVersion': '2026-07-28' };
  const [list, old] = await talk(benchOf(true), { id: 1, method: 'tools/list', params: { _meta } },
    { id: 2, method: 'tools/list', params: { _meta: { 'io.modelcontextprotocol/protocolVersion': '1999-01-01' } } });
  assert.equal(list.result?.resultType, 'complete');
  assert.equal(old.error?.code, -32022);
});

test('a change is written in the file, and taken back', async () => {
  const bench = benchOf(true);
  const [made] = await talk(bench, call(1, 'add_sets', { numbers: ['10'] }));
  assert.equal(toldIn(made).changed, true);
  assert.deepEqual(setsIn(), ['10-1']);
  const [undone, nothing] = await talk(bench, call(1, 'undo'), call(2, 'undo'));
  assert.deepEqual([toldIn(undone).undone, setsIn(), nothing.result?.isError], [true, [], true]);
});

test('what the person did since is never taken back', async () => {
  const bench = benchOf(true);
  await talk(bench, call(1, 'add_sets', { numbers: ['10'] }));
  writeFileSync(file, writeProject({ ...readProject(readFileSync(file, 'utf8')), name: 'Ours' }));
  const [refused] = await talk(bench, call(1, 'undo'));
  assert.equal(refused.result?.isError, true);
  assert.deepEqual(setsIn(), ['10-1']);
});

test('a project that may only be read stays as it is, and changes can be tried', async () => {
  const [list, refused, tried] = await talk(benchOf(false), { id: 1, method: 'tools/list' }, call(2, 'add_sets', { numbers: ['10'] }),
    call(3, 'add_sets', { numbers: ['10'], onlyTry: true }));
  assert.equal(list.result?.tools?.some(({ name }) => name === 'undo'), false);
  assert.match(refused.result!.content![0].text, /only be read/);
  assert.equal(toldIn(tried).onlyTried, true);
  assert.deepEqual(setsIn(), []);
});

test('what is not understood is said, and the talk goes on', async () => {
  const answers = await talk(benchOf(true), 'not json', { id: 1, method: 'sing' }, call(2, 'sing'), '7', { id: 3, method: 'ping' });
  assert.deepEqual(answers.map(({ id, error }) => [id, error?.code]), [[null, -32700], [1, -32601], [2, -32602], [3, undefined]]);
});
