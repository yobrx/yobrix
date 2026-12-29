// The limits of the code of `src`, and what is over them. Each one is where the code already is, but for a few: see docs/contributing.md.
import type { Known, Rule } from './found.ts';
import { unused, untested } from './links.ts';
import { type Read, read, written } from './reading.ts';
import { depths, fileLengths, functionsOf, lengths, parameters, ways } from './sizes.ts';
import { copies } from './twice.ts';
import { leftToDebug, silenced, swallowed, typesGivenUp, withoutIssue } from './words.ts';

/** What was over a limit when it came. An entry may go down or go away, never up. */
export const KNOWN = 'tests/quality.known.json';
export type { Known };

/** Texts: long because there is much to say. */
const DATA = /^src\/lang\//;
const COPY = 60;

export const judgedIn = (all: Read[]): Read[] => all.filter(({ file }) => file.startsWith('src/') && !DATA.test(file));

export const repository = (): Read[] => written('{src,scripts,tests}/**/*.{ts,tsx}').map((file) => read(file));

/** `all`: every file of the repository, since what one gives may be taken anywhere. */
export function rules(all: Read[]): Rule[] {
  const code = judgedIn(all);
  const functions = functionsOf(code);
  return [
    { name: 'length of a file', counts: 'lines of code', most: 300, instead: 'cut it by topic', found: fileLengths(code) },
    {
      name: 'length of a function', counts: 'lines of code', most: 60,
      instead: 'cut it into named ones',
      found: lengths(functions, false),
    },
    {
      name: 'length of a component or a hook', counts: 'lines of code', most: 80,
      instead: 'cut it into named ones',
      found: lengths(functions, true),
    },
    {
      name: 'ways through a function', counts: 'ways (if, loops, cases, ?:, &&, ||, ??)', most: 20, instead: 'give a name to a part of it',
      found: ways(functions),
    },
    {
      name: 'depth of the blocks', counts: 'blocks one in the other', most: 4,
      instead: 'leave early, or give a name to the inner one',
      found: depths(functions),
    },
    { name: 'parameters', counts: 'parameters', most: 6, instead: 'give an object with names', found: parameters(functions) },
    {
      name: 'written twice', counts: 'words in a row', most: COPY - 1,
      instead: 'put it in one place that both call',
      found: copies(code, COPY),
    },
    {
      name: 'given to nobody', counts: 'export', most: 0,
      instead: 'take `export` out, or the whole if nothing uses it',
      found: unused(all, code),
    },
    {
      name: 'far from any test', counts: 'file of the model that no test calls, nor what uses it', most: 0,
      instead: 'write its test at the same place in tests/model',
      found: untested(all, code.filter(({ file }) => file.startsWith('src/model/'))),
    },
    {
      name: 'types given up', counts: '`any` or `as … as`', most: 0,
      instead: 'say the type, or `unknown` for what comes from outside',
      found: typesGivenUp(code),
    },
    { name: 'tools silenced', counts: 'comment', most: 0, instead: 'mend what the tool says', found: silenced(code) },
    {
      name: 'left to debug', counts: 'call', most: 0,
      instead: 'take it out; what went wrong is told with console.warn',
      found: leftToDebug(code),
    },
    {
      name: 'work without an issue', counts: 'comment', most: 0,
      instead: 'do it, or open an issue and write its number: TODO #12',
      found: withoutIssue(code),
    },
    { name: 'errors swallowed', counts: 'empty catch', most: 0, instead: 'say in it why nothing is to be done', found: swallowed(code) },
  ];
}
