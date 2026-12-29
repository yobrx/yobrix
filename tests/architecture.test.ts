// The layers of the project, and what its documents say of it: see docs/architecture.md and docs/contributing.md.
import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const LINE = 140;
/** A page of the documentation longer than that (lines) is about two things: it becomes two. */
const PAGE = 200;
/** What each layer may know: folders of `src`, then packages. */
const LAYERS: { [folder: string]: { knows: string[]; packages: string[] } } = {
  model: { knows: ['model'], packages: [] },
  lang: { knows: ['lang'], packages: [] },
  i18n: { knows: ['i18n', 'lang'], packages: [] },
  told: { knows: ['told', 'i18n', 'model'], packages: [] },
  assistant: { knows: ['assistant', 'told', 'i18n', 'model'], packages: [] },
  computer: { knows: ['computer', 'assistant', 'told', 'i18n', 'lang', 'model'], packages: ['node:'] },
  browser: { knows: ['browser', 'model'], packages: [] },
  controller: { knows: ['controller', 'browser', 'told', 'i18n', 'model'], packages: ['react'] },
  view: { knows: ['view', 'controller', 'told', 'i18n', 'model'], packages: ['react'] },
  parts: { knows: ['parts', 'view', 'controller', 'browser', 'i18n', 'model'], packages: ['react'] },
  app: { knows: ['app', 'view', 'controller', 'browser', 'i18n', 'model'], packages: ['react'] },
};

const read = (file: string): string => readFileSync(file, 'utf8');
const all = globSync('{src,scripts,tests}/**/*.{ts,tsx}').sort();
const code = all.filter((file) => !file.startsWith('tests/'));
const layerOf = (file: string): string => file.split(path.sep)[1];
/**
 * What a file imports: other files of the project from its root, and packages by their name. `onlyTypes`: nothing of it is left once built.
 */
const importsOf = (file: string): { from: string; onlyTypes: boolean }[] => (
  [...read(file).matchAll(/^(?:import|export)(\s[^;]*?)from '([^']+)'|^import '([^']+)'/gm)].map(([, names = '', from, alone]) => {
    const [, listed] = /^\s*\{([^}]*)\}\s*$/.exec(names) ?? [];
    const onlyTypes = /^\s*type\s/.test(names) || (listed?.split(',').every((name) => /^\s*(type\s.*)?$/s.test(name)) ?? false);
    const said = from ?? alone;
    return { from: said.startsWith('.') ? path.join(path.dirname(file), said) : said, onlyTypes };
  })
);

/** Fails with the list of what is wrong, one a line. */
const none = (wrong: string[], why: string) => assert.equal(wrong.length, 0, `${why}\n  ${wrong.join('\n  ')}`);

for (const [layer, { knows, packages }] of Object.entries(LAYERS)) {
  test(`src/${layer} only knows ${[...knows, ...packages].join(', ')}`, () => {
    const wrong = code.filter((file) => layerOf(file) === layer).flatMap((file) => importsOf(file)
      .filter(({ from }) => {
        if (from.startsWith('src/')) return !knows.includes(layerOf(from));
        return !packages.some((name) => from.startsWith(name));
      })
      .map(({ from }) => `${file} imports ${from}`));
    none(wrong, 'An import goes the wrong way:');
  });
}

test('the tests are all in their folder, and the code does without them', () => {
  none(code.filter((file) => /\.(test|kit)\.tsx?$/.test(file)), 'These belong in `tests`:');
  none(code.filter((file) => file.startsWith('src/') && importsOf(file).some(({ from }) => from.startsWith('tests/'))), 'These need a test:');
});

test('the model reaches nothing: neither the network, nor the disk, nor what a browser keeps', () => {
  const reaches = /\b(fetch|localStorage|sessionStorage|indexedDB|process|document|window)\b(?=[.(])/;
  const wrong = code.filter((file) => file.startsWith('src/model/')).flatMap((file) => read(file).split('\n')
    .flatMap((line, i) => (reaches.test(line) && !/^\s*(\/\/|\/?\*)/.test(line) ? [`${file}:${i + 1} ${line.trim()}`] : [])));
  none(wrong, 'These reach it themselves:');
});

test('every folder of the code has its layer', () => {
  none([...new Set(code.filter((file) => file.startsWith('src/')).map(layerOf))].filter((layer) => !(layer in LAYERS)), 'What may these know?');
});

test('no module imports itself through others', () => {
  const next = new Map(code.map((file) => [file, importsOf(file)
    .filter(({ from, onlyTypes }) => from.startsWith('src/') && !onlyTypes).map(({ from }) => from)]));
  const done = new Set<string>();
  const wrong: string[] = [];
  const follow = (file: string, way: string[]) => {
    if (way.includes(file)) { wrong.push([...way.slice(way.indexOf(file)), file].join(' → ')); return; }
    if (done.has(file)) return;
    for (const from of next.get(file) ?? []) follow(from, [...way, file]);
    done.add(file);
  };
  for (const file of code) follow(file, []);
  none(wrong, 'These go round in circles:');
});

test(`lines hold in ${LINE} characters, but for a text that cannot be cut`, () => {
  const wrong = all.filter((file) => !file.startsWith('src/lang/')).flatMap((file) => read(file).split('\n')
    .flatMap((line, i) => (line.length > LINE && !/['"`]/.test(line) ? [`${file}:${i + 1}`] : [])));
  none(wrong, 'These are too long:');
});

const documents = ['README.md', 'README.fr.md', 'AGENTS.md', 'CLAUDE.md', ...globSync('docs/**/*.md'), ...globSync('.claude/skills/**/*.md')];

test(`a page of the documentation holds in ${PAGE} lines, and can be reached from another`, () => {
  const long = documents.map((file) => ({ file, lines: read(file).split('\n').length })).filter(({ lines }) => lines > PAGE);
  none(long.map(({ file, lines }) => `${file}: ${lines} lines`), 'These are too long:');
  const reached = new Set(documents.flatMap((file) => [...read(file).matchAll(/\]\((?!https?:)([^)#]+)/g)]
    .map(([, to]) => path.join(path.dirname(file), to))));
  none(documents.filter((file) => file.startsWith('docs/') && !reached.has(file)), 'Nothing leads to these:');
});

test('the documents name files and titles that exist', () => {
  /** The end of a link to a title, as GitHub makes it. */
  const anchors = (file: string) => [...read(file).matchAll(/^#+ (.*)$/gm)]
    .map(([, title]) => title.toLowerCase().replace(/[^\p{L}\p{N}_\- ]/gu, '').replaceAll(' ', '-'));
  const named = all.map((file) => path.basename(file));
  const wrong = documents.flatMap((file) => {
    const said = read(file);
    const links = [...said.matchAll(/\]\((?!https?:)([^)#]*)#?([^)]*)\)/g)].filter(([, to, title]) => {
      const target = to ? path.join(path.dirname(file), to) : file;
      return !existsSync(target) || (title && !anchors(target).includes(title));
    }).map(([link]) => link);
    const files = [...said.matchAll(/`((?:src|docs|scripts|examples)\/[\w./-]+)`/g)].map(([, one]) => one).filter((one) =>
      !existsSync(one));
    const names = [...said.matchAll(/`([\w-]+\.tsx?)`/g)].map(([, one]) => one).filter((one) =>
      !named.includes(one) && !/Case\.tsx?$|-case\.ts$/.test(one));
    return [...links, ...files, ...names].map((one) => `${file}: ${one}`);
  });
  none(wrong, 'These are nowhere:');
});
