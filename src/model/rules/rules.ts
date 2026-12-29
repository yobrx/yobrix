// The rules of a person: this goes there. They are followed in their order, and each one takes its parts and its cells before the next.
import type { Size } from '../containers/containers.ts';
import { fits, litresOf } from '../plan/lots.ts';
import type { Cell, Item, Piece } from '../plan/types.ts';

/** What a rule is about. All that is said must be true; of several values for one thing, one is enough. */
export interface RuleMatch {
  categories?: string[];
  /** The number of a part stands for its printed variants too. */
  parts?: string[];
  /** A word of the name. */
  word?: string;
  /** What holds in this box. */
  within?: Size;
}

/** Where it goes: a container, some of its units, some of their cells. */
export interface RuleTarget {
  container: string;
  units?: number[];
  cells?: number[];
}

interface Base {
  id: string;
  on: boolean;
}

export interface PlaceRule extends Base {
  kind: 'place';
  match: RuleMatch;
  target: RuleTarget;
  /** Nowhere else, even when it does not fit. Otherwise what does not fit goes with the rest. */
  only: boolean;
  /** Nothing else goes there. */
  reserve: boolean;
}

/** `container`: null for the smallest one that holds them. `isShared`: other parts may go in the room they leave. */
export type FiguresRule = Base & { kind: 'figures'; container: string | null; isShared?: boolean };
export type SmallRule = Base & { kind: 'small' };
export type Rule = PlaceRule | FiguresRule | SmallRule;

const plain = (text: string): string => text.trim().toLocaleLowerCase('en');

/** Without it, a rule would be about everything. */
const saysSomething = ({ categories, parts, word, within }: RuleMatch): boolean =>
  !!(categories?.length || parts?.length || word?.trim() || within);

/** Whether a part, with its variants, is what a rule is about. One of them with the number or the word is enough. */
export function matches(match: RuleMatch, category: string, pieces: Piece[]): boolean {
  if (!saysSomething(match)) return false;
  const { categories, parts, within } = match;
  const word = plain(match.word ?? '');
  const named = (number: string) => pieces.some(({ part, base }) => plain(part) === plain(number) || plain(base) === plain(number));
  if (categories?.length && !categories.some((one) => plain(one) === plain(category))) return false;
  if (parts?.length && !parts.some(named)) return false;
  if (word && !pieces.some(({ name }) => plain(name).includes(word))) return false;
  return !within || pieces.every((piece) => piece.size && fits(piece, within));
}

export const isTarget = ({ container, units, cells }: RuleTarget, cell: Cell): boolean =>
  cell.container === container && (!units?.length || units.includes(cell.unit)) && (!cells?.length || cells.includes(cell.cell));

/** The containers of which a rule names a unit or a cell: their numbers must stay, or the rule would mean another box. */
export const namedOnes = (rules: Rule[]): Set<string> =>
  new Set(rules.flatMap((rule) => (rule.kind === 'place' && rule.on && (rule.target.units?.length || rule.target.cells?.length)
    ? [rule.target.container] : [])));

/** Sets apart what a rule is about. A part is never cut from its variants. */
export function takeMatching(items: Item[], match: RuleMatch): { taken: Item[]; rest: Item[] } {
  const taken: Item[] = [];
  const rest: Item[] = [];
  for (const item of items) {
    const [yes, no]: [Piece[], Piece[]] = [[], []];
    for (const pieces of Map.groupBy(item.pieces, ({ base }) => base).values())
      (matches(match, item.category, pieces) ? yes : no).push(...pieces);
    if (!yes.length) rest.push(item);
    else if (!no.length) taken.push(item);
    else {
      taken.push({ ...item, litres: litresOf(yes), pieces: yes });
      rest.push({ ...item, litres: litresOf(no), pieces: no });
    }
  }
  return { taken, rest };
}
