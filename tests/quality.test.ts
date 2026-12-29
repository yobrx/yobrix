// The limits of the code: its size, what is written twice, what nobody uses, and what is not left in it. See docs/contributing.md.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { type Rule, better, over, worse } from '../scripts/quality/found.ts';
import { read } from '../scripts/quality/reading.ts';
import { KNOWN, type Known, repository, rules } from '../scripts/quality/rules.ts';

const known = JSON.parse(readFileSync(KNOWN, 'utf8')) as Known;
const all = rules(repository());

for (const rule of all)
  test(`${rule.name}: ${rule.most || 'no'} ${rule.counts}${rule.most ? ' at most' : ''}`, () => {
    const wrong = worse(rule, known);
    assert.equal(wrong.length, 0, `Too much; ${rule.instead}:\n  ${wrong.join('\n  ')}`);
  });

test('what was over a limit is written as it is now', () => {
  const lines = readFileSync(KNOWN, 'utf8').split('\n');
  const lineOf = (rule: string, key: string) => lines.indexOf(`  "${rule}": {`) + 2 + Object.keys(known[rule]).indexOf(key);
  const wrong = all.flatMap((rule) => better(rule, known).map(({ key, before, now }) => {
    return `${KNOWN}:${lineOf(rule.name, key)} ${rule.name}, "${key}": ${now ? `${before} becomes ${now}` : 'to take out'}`;
  }));
  assert.equal(wrong.length, 0, `Better than it was. Write it, so that it stays: node scripts/quality.ts lower\n  ${wrong.join('\n  ')}`);
  const names = all.map(({ name }) => name);
  assert.deepEqual(Object.keys(known).filter((name) => !names.includes(name)), [], `No rule has these names, in ${KNOWN}:`);
});

// ---------- The rules themselves ----------

const long = (lines: number) => Array.from({ length: lines }, (_, i) => `  use(${i});`).join('\n');
const deep = (blocks: number): string => (blocks ? `if (a) { ${deep(blocks - 1)} }` : 'b();');
/** 84 words. */
const tune = Array.from({ length: 12 }, (_, i) => `play(${i}, 'a');`);

const SAMPLES: { [rule: string]: { wrong: string; right: string } } = {
  'length of a file': { wrong: long(301), right: `${long(300)}\n// A comment.\n\n` },
  'length of a function': { wrong: `function a() {\n${long(59)}\n}`, right: `function a() {\n${long(58)}\n// A comment.\n}` },
  'length of a component or a hook': { wrong: `const useA = () => {\n${long(79)}\n};`, right: `const useA = () => {\n${long(78)}\n};` },
  'ways through a function': {
    wrong: `const a = () => ${Array(21).fill('b').join(' || ')};`, right: `const a = () => ${Array(20).fill('b').join(' || ')};`,
  },
  'depth of the blocks': { wrong: `function a() { ${deep(5)} }`, right: `function a() { ${deep(4)} else if (b) c(); }` },
  parameters: { wrong: 'const a = (b, c, d, e, f, g, h) => {};', right: 'const a = ({ b, c, d, e, f, g, h }) => {};' },
  'written twice': {
    wrong: `${tune.join('\n')}\nstop();\n${tune.join(' // Again.\n')}`,
    right: `${tune.join('\n')}\nstop();\n${tune.slice(0, 7).join('\n')}`,
  },
  'given to nobody': {
    wrong: 'export const a = 1;\nexport const b = a;', right: 'const a = 1;\nexport type B = 1;\ntype C = B | typeof a;',
  },
  'far from any test': { wrong: 'const a = 1;', right: "import type { A } from './a.ts';\ntype B = A;" },
  'types given up': { wrong: 'const a = b as unknown as string;', right: 'const any = b as string;' },
  'tools silenced': { wrong: '// @ts-ignore\na();', right: 'a(); // It ignores the rest.' },
  'left to debug': { wrong: "console.log('a');", right: "console.warn('a');" },
  'work without an issue': { wrong: '// TODO: the rest.', right: '// TODO #12: the rest.' },
  'errors swallowed': { wrong: 'try { a(); } catch {}', right: 'try { a(); } catch { /* It is only a wish. */ }' },
};

test('each rule sees what it is for, and nothing in what is right', () => {
  assert.deepEqual(Object.keys(SAMPLES), all.map(({ name }) => name));
  for (const [name, { wrong, right }] of Object.entries(SAMPLES)) {
    const seen = (text: string) => over(rules([read('src/model/sample.ts', text)]).find((rule) => rule.name === name)!).size;
    assert.ok(seen(wrong) > 0, `${name}: nothing is seen in\n${wrong}`);
    assert.equal(seen(right), 0, `${name}: something is seen in\n${right}`);
  }
});

test('an entry may go down, never up, and a new one of the same name is counted with it', () => {
  const rule = (...sizes: number[]): Rule =>
    ({ name: 'size', counts: 'lines', most: 10, instead: '', found: sizes.map((size, i) => ({ key: 'a', at: `a:${i + 1}`, size })) });
  const before: Known = { size: { a: 20 } };
  assert.deepEqual(worse(rule(20), before), []);
  assert.deepEqual(worse(rule(21), before), ['a:1 21 lines, 20 at most']);
  assert.deepEqual(worse(rule(20, 11), before), ['a:1 31 lines, 20 at most (and a:2)']);
  assert.deepEqual(worse(rule(11), {}), ['a:1 11 lines, 10 at most']);
  assert.deepEqual(better(rule(12), before), [{ key: 'a', before: 20, now: 12 }]);
  assert.deepEqual(better(rule(10), before), [{ key: 'a', before: 20, now: 0 }]);
});
