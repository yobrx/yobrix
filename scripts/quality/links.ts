// What the files give each other: what is given to nobody, and what no test goes through.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Found } from './found.ts';
import { type Piece, type Read, through } from './reading.ts';

/** `names`: `*` when a file is taken whole. `runs`: something of it is left once the types are gone. */
type Taken = { by: string; from: string; names: string[]; runs: boolean };
type Given = { name: string; start: number; type: boolean; apart: boolean };

const wordOf = (piece: unknown): string => {
  const { name, value } = piece as { name?: string; value?: string };
  return name ?? value ?? '';
};
const list = (piece: Piece, of: string): Piece[] => (piece[of] as Piece[] | undefined) ?? [];

const isType = ({ importKind, exportKind }: Piece): boolean => importKind === 'type' || exportKind === 'type';
const nameTaken = (one: Piece): string => {
  if (one.type === 'ImportDefaultSpecifier') return 'default';
  return one.type === 'ImportNamespaceSpecifier' ? '*' : wordOf(one.imported ?? one.local);
};

function takenBy({ file, whole }: Read): Taken[] {
  const taken: Taken[] = [];
  through(whole, (piece) => {
    const from = wordOf(piece.source ?? {});
    if (!from.startsWith('.')) return;
    const listed = list(piece, 'specifiers');
    const isListed = piece.type === 'ImportDeclaration' || piece.type === 'ExportNamedDeclaration';
    const names = isListed ? listed.map(nameTaken) : ['*'];
    const runs = piece.type !== 'TSImportType' && !isType(piece) && (!listed.length || !listed.every(isType));
    taken.push({ by: file, from: path.join(path.dirname(file), from), names, runs });
  });
  return taken;
}

/** The names a pattern gives: `{ a, b: [c] }`. */
const namesIn = (pattern: Piece | null): Piece[] => {
  if (!pattern) return [];
  if (pattern.type === 'Identifier') return [pattern];
  const properties = list(pattern, 'properties').map((one) => one.value ?? one.argument);
  const held = [...properties, ...list(pattern, 'elements'), pattern.left, pattern.argument];
  return (held as (Piece | null | undefined)[]).flatMap((one) => namesIn(one ?? null));
};

function givenBy({ whole }: Read): Given[] {
  return list(whole, 'body').flatMap((piece): Given[] => {
    if (piece.type === 'ExportDefaultDeclaration') return [{ name: 'default', start: piece.start, type: false, apart: true }];
    if (piece.type !== 'ExportNamedDeclaration') return [];
    const said = piece.declaration as Piece | null;
    const listed = list(piece, 'specifiers').map(({ exported, start }) => ({ name: wordOf(exported), start, type: false, apart: true }));
    if (!said) return listed;
    const type = /^(TSTypeAlias|TSInterface|Class)/.test(said.type);
    if (said.id) return [{ name: wordOf(said.id), start: said.start, type, apart: true }];
    return list(said, 'declarations').flatMap(({ id }) => namesIn(id as Piece)
      .map(({ name, start }) => ({ name: String(name), start, type, apart: (id as Piece).type === 'Identifier' })));
  });
}

/** What another application takes, by `exports` of `package.json`, and what a program of `scripts` builds from its path. */
function entries(all: Read[]): Set<string> {
  const { exports } = JSON.parse(readFileSync('package.json', 'utf8')) as { exports: Record<string, string | Record<string, string>> };
  const outside = Object.values(exports).flatMap((one) => (typeof one === 'string' ? [one] : Object.values(one)))
    .map((to) => to.replace('./dist/', 'src/').replace(/(\.d)?\.[jt]s$/, ''));
  const built = all.filter(({ file }) => file.startsWith('scripts/'))
    .flatMap(({ bare }) => [...bare.matchAll(/'(src\/[\w./-]+)\.tsx?'/g)].map(([, one]) => one));
  return new Set([...outside, ...built]);
}

const bareName = (file: string): string => file.replace(/\.tsx?$/, '');

/** The names taken from each file by some others. */
function namesTaken(all: Read[]): Map<string, Set<string>> {
  const taken = new Map<string, Set<string>>();
  for (const { from, names } of all.flatMap(takenBy)) taken.set(from, new Set([...taken.get(from) ?? [], ...names]));
  return taken;
}

/** What is given and that no other file takes. `all`: the whole repository; `judged`: the files to look at. */
export function unused(all: Read[], judged: Read[]): Found[] {
  const isTest = ({ file }: Read) => file.startsWith('tests/');
  const [byCode, byTests] = [namesTaken(all.filter((one) => !isTest(one))), namesTaken(all.filter(isTest))];
  const open = entries(all);
  return judged.filter(({ file }) => !open.has(bareName(file))).flatMap((read) => {
    const names = byCode.get(read.file);
    if (names?.has('*')) return [];
    const uses = (name: string) => read.bare.split(new RegExp(`(?<![\\w$])${name.replaceAll('$', '\\$')}(?![\\w$])`)).length > 2;
    // Used in its own file, it may be given to a test, or for its name when it is a type or a class: what others take is made of it.
    // The names of one pattern are given together.
    const mayBe = ({ name, type, apart }: Given) => type || !apart || byTests.get(read.file)?.has(name) || byTests.get(read.file)?.has('*');
    return givenBy(read).filter((one) => !names?.has(one.name) && !(mayBe(one) && uses(one.name)))
      .map(({ name, start }) => ({ key: `${read.file} ${name}`, at: `${read.file}:${read.lineAt(start)}`, size: 1 }));
  });
}

/** Whether a file does something, rather than only say types or pass on what others give. */
const acts = ({ whole }: Read): boolean => list(whole, 'body').some(({ type, source, declaration }) =>
  !/^(Import|TS)|^ExportAll/.test(type) && !source && !/^TS/.test((declaration as Piece | null)?.type ?? ''));

/** The files without a test of their own, that no test calls either, neither them nor what is made of them, one step away. */
export function untested(all: Read[], judged: Read[]): Found[] {
  const taken = all.flatMap(takenBy).filter(({ runs }) => runs);
  const files = new Set(all.map(({ file }) => file));
  const called = new Set(taken.filter(({ by }) => by.startsWith('tests/')).map(({ from }) => from));
  const isTested = (file: string) => called.has(file) || files.has(`${bareName(file).replace('src/', 'tests/')}.test.ts`);
  const within = new Set(taken.filter(({ by }) => isTested(by)).map(({ from }) => from));
  return judged.filter((read) => !isTested(read.file) && !within.has(read.file) && acts(read))
    .map(({ file }) => ({ key: file, at: `${file}:1`, size: 1 }));
}
