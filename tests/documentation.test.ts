// The documentation in its two languages: each page has its French one, made the same way. See docs/contributing.md.
import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const FRENCH = 'docs/fr/';
const read = (file: string) => readFileSync(file, 'utf8');
/** The pages that are not in `docs`, whose French one is next to them. */
const AT_ROOT = ['README.md', 'CHANGELOG.md'];
const english = [...AT_ROOT, ...globSync('docs/**/*.md').filter((file) => !file.startsWith(FRENCH))].sort();
const inFrench = (file: string) => (AT_ROOT.includes(file) ? file.replace(/md$/, 'fr.md') : file.replace(/^docs\//, FRENCH));
const none = (wrong: string[], why: string) => assert.deepEqual(wrong, [], why);

/** How a page is made, whatever its language. */
function shape(file: string): Record<string, string | number> {
  const whole = read(file);
  const text = whole.replace(/```.*?```/gs, '');
  const count = (what: RegExp, within = text) => [...within.matchAll(what)].length;
  return {
    titles: [...text.matchAll(/^#+(?= )/gm)].map(([level]) => level.length).join(' '),
    lists: count(/^\s*(?:-|\d+\.) /gm),
    tables: count(/^\|/gm),
    code: count(/^\s*```/gm, whole),
    links: count(/\]\((?!https?:)/g),
    pictures: count(/!\[|<img /g),
  };
}

test('each page of the documentation has its French one, and the other way round', () => {
  none(english.map(inFrench).filter((file) => !existsSync(file)), 'These are to be written:');
  const wanted = new Set(english.map(inFrench));
  none(globSync(`${FRENCH}**/*.md`).filter((file) => !wanted.has(file)), 'These have no English page any more:');
});

test('what changed is said for each version, in both languages, the last one first', () => {
  const versions = (file: string) => [...read(file)
    .matchAll(/^(?:## |\| )(\d+\.\d+\.\d+),? (?:\| )?(\d{4}-\d\d-\d\d)/gm)].map(([, version, date]) => `${version} ${date}`);
  const { version: VERSION } = JSON.parse(read('package.json')) as { version: string };
  const all = versions('CHANGELOG.md');
  assert.deepEqual(versions('CHANGELOG.fr.md'), all);
  assert.ok(all[0].startsWith(`${VERSION} `), `CHANGELOG.md starts with ${all[0]}, and not with ${VERSION}`);
  assert.deepEqual(all, [...all].sort((a, b) => b.localeCompare(a, 'en', { numeric: true })));
});

test('a page and its French one have the same titles, lists, tables, code, links and pictures', () => {
  const wrong = english.filter((file) => existsSync(inFrench(file))).flatMap((file) => {
    const [one, other] = [shape(file), shape(inFrench(file))];
    return Object.keys(one).filter((what) => one[what] !== other[what])
      .map((what) => `${inFrench(file)}: ${what}, ${one[what]} in English, ${other[what]} in French`);
  });
  none(wrong, 'One was changed without the other:');
});

test('the pictures of the documentation are there, in both languages, and each one is shown', () => {
  const pages = [...english, ...english.map(inFrench)].filter((file) => existsSync(file));
  const shown = new Set(pages.flatMap((file) => [...read(file).matchAll(/(?:\]\(|src=")(?!https:)([^)"]+\.(?:webp|gif|mp4|svg))/g)]
    .map(([, to]) => path.join(path.dirname(file), to))));
  none([...shown].filter((file) => !existsSync(file)), 'These are to be taken:');
  none(globSync('docs/**/*.{webp,gif,mp4,svg}').filter((file) => !shown.has(file)), 'No page shows these:');
});
