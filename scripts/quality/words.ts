// What is not left in the code: types given up, orders to a tool, lines written to look for a bug, work without its issue.
import type { Found } from './found.ts';
import { type Piece, type Read, through } from './reading.ts';

/** One entry a file, with the lines, for what `see` tells apart. */
const byFile = (all: Read[], see: (read: Read) => number[]): Found[] => all.flatMap((read) => {
  const lines = see(read).map(read.lineAt);
  if (!lines.length) return [];
  const more = lines.length > 1 ? `lines ${lines.join(', ')}` : undefined;
  return [{ key: read.file, at: `${read.file}:${lines[0]}`, size: lines.length, more }];
});

const pieces = (read: Read, is: (piece: Piece) => unknown): number[] => {
  const found: number[] = [];
  through(read.whole, (piece) => { if (is(piece)) found.push(piece.start); });
  return found;
};
const comments = (read: Read, is: RegExp): number[] => read.comments.filter(({ value }) => is.test(value)).map(({ start }) => start);

/** `any`, and `x as unknown as T`, which says that nobody checks. */
export const typesGivenUp = (all: Read[]): Found[] => byFile(all, (read) => pieces(read, ({ type, expression }) =>
  type === 'TSAnyKeyword' || (type === 'TSAsExpression' && (expression as Piece).type === 'TSAsExpression')));

export const silenced = (all: Read[]): Found[] => byFile(all, (read) =>
  comments(read, /@ts-(ignore|expect-error|nocheck)|(eslint|oxlint|biome)-(disable|ignore)/));

/** These talk to whoever started them in a terminal; the others only have `console.warn` and `console.error`, for what went wrong. */
const PROGRAMS = /^src\/(app\/|computer\/command-line\.ts$)/;
const debugs = ({ type, object, property }: Piece): boolean => {
  if (type === 'DebuggerStatement') return true;
  const [on, what] = [object, property].map((one) => (one as { name?: string } | undefined)?.name ?? '');
  return on === 'console' && !/^(warn|error)$/.test(what);
};
export const leftToDebug = (all: Read[]): Found[] => byFile(all.filter(({ file }) => !PROGRAMS.test(file)), (read) => pieces(read, debugs));

export const withoutIssue = (all: Read[]): Found[] => byFile(all, (read) => comments(read, /\b(TODO|FIXME|HACK|XXX)\b(?!.*#\d)/));

export const swallowed = (all: Read[]): Found[] => byFile(all, (read) => pieces(read, ({ type, body }) => {
  const { start, end, body: held } = (body ?? {}) as Piece;
  return type === 'CatchClause' && !(held as Piece[]).length && read.text.slice(start, end).replace(/\s/g, '') === '{}';
}));
