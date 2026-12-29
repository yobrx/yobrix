// How big the files and the functions are, and how hard to follow.
import type { Found } from './found.ts';
import { type Piece, type Read, inside, through } from './reading.ts';

/** The lines that hold code: a comment or a blank line costs nothing. */
const linesIn = ({ bare }: Read, { start, end }: Piece): number => bare.slice(start, end).split('\n').filter((line) => line.trim()).length;

export const fileLengths = (all: Read[]): Found[] =>
  all.map((one) => ({ key: one.file, at: `${one.file}:1`, size: linesIn(one, one.whole) }));

const FUNCTION = /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/;
const CLASS = /^Class(Declaration|Expression)$/;
/** Each one is another way to go through a function. */
const BRANCH = /^(IfStatement|ConditionalExpression|LogicalExpression|For\w*Statement|(Do)?WhileStatement|CatchClause)$/;
/** Each one goes a step deeper. */
const BLOCK = /^(IfStatement|For\w*Statement|(Do)?WhileStatement|SwitchStatement|TryStatement)$/;

type Function = { read: Read; piece: Piece; name: string; key: string };

const wordOf = (piece: unknown): string | undefined => {
  const { name, value } = (piece ?? {}) as { name?: unknown; value?: unknown };
  return [name, value].find((one) => typeof one === 'string') as string | undefined;
};

const isNamed = ({ type }: Piece): boolean => FUNCTION.test(type) || CLASS.test(type);

/** The name of a function or a class: its own, that of what holds it, or that of what it is given to. */
function nameOf({ text }: Read, piece: Piece, around: Piece[]): string {
  const own = wordOf(piece.id);
  if (own) return own;
  const call = around.at(-1);
  if (call?.type === 'CallExpression' && around.at(-2)?.type !== 'VariableDeclarator') {
    const { start, end } = call.callee as Piece;
    return `${text.slice(start, end).split('\n')[0]}()`;
  }
  const holder = call?.type === 'CallExpression' ? around.at(-2) : call;
  return wordOf(holder?.id) ?? wordOf(holder?.key) ?? 'unnamed';
}

export const functionsOf = (all: Read[]): Function[] => all.flatMap((read) => {
  const found: Function[] = [];
  through(read.whole, (piece, around) => {
    if (!FUNCTION.test(piece.type)) return;
    const outer = around.flatMap((one, i) => (isNamed(one) ? [nameOf(read, one, around.slice(0, i))] : []));
    const name = nameOf(read, piece, around);
    found.push({ read, piece, name, key: `${read.file} ${[...outer, name].join('.')}` });
  });
  return found;
});

const measured = (functions: Function[], size: (one: Function) => number): Found[] =>
  functions.map((one) => ({ key: one.key, at: `${one.read.file}:${one.read.lineAt(one.piece.start)}`, size: size(one) }));

/** A component or a hook, which holds the small functions that share its state. */
const holdsState = ({ name, read: { file } }: Function): boolean =>
  /^use[A-Z]/.test(name) || (file.endsWith('.tsx') && /^[A-Z]/.test(name));

export const lengths = (functions: Function[], state: boolean): Found[] =>
  measured(functions.filter((one) => holdsState(one) === state), ({ read, piece }) => linesIn(read, piece));

/** The ways through a function, without those of the functions it holds. */
export const ways = (functions: Function[]): Found[] => measured(functions, ({ piece }) => {
  const count = (one: Piece): number => inside(one).filter(({ type }) => !FUNCTION.test(type))
    .reduce((sum, held) => sum + count(held), BRANCH.test(one.type) || (one.type === 'SwitchCase' && one.test) ? 1 : 0);
  return 1 + count(piece);
});

/** How many blocks are one in the other. An `else if` is beside its `if`, not in it. */
export const depths = (functions: Function[]): Found[] => measured(functions, ({ piece }) => {
  const depth = (one: Piece, beside = false): number => {
    const held = inside(one).filter(({ type }) => !FUNCTION.test(type))
      .map((x) => depth(x, one.type === 'IfStatement' && x === one.alternate));
    return Math.max(0, ...held) + (BLOCK.test(one.type) && !beside ? 1 : 0);
  };
  return depth(piece);
});

export const parameters = (functions: Function[]): Found[] => measured(functions, ({ piece }) => (piece.params as Piece[]).length);
