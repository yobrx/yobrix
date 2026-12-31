// The part each part is a variant of: printed, with a pattern, or of another mould. All of them are sorted together.

/** What the catalogue says of two parts: `P` a print, `T` a pattern, `M` a mould, `A` one that can stand for the other. */
export interface Relation {
  type: string;
  child: string;
  parent: string;
}

/** `alike.json.gz`: the numbers of the parts that can stand for one another, group by group. */
export const ALIKE_FILE = 'alike.json.gz';
export type Alike = string[][];

/** A left one and a right one are no such pair: Rebrickable says it otherwise. */
export function alikeIn(relations: Relation[]): Alike {
  const groups = new Map<string, Set<string>>();
  for (const { type, child, parent } of relations) {
    if (type !== 'A' && type !== 'M') continue;
    const group = new Set([...groups.get(child) ?? [child], ...groups.get(parent) ?? [parent]]);
    for (const number of group) groups.set(number, group);
  }
  return [...new Set(groups.values())].map((group) => [...group]);
}

const HOPS = 4;
const TYPES = ['P', 'T', 'M'];
const PRINT = /(pr|pat|pb|px|ps|bpr|stk)\d+[a-z0-9]*$/i;

/** By the relations first; else by the number without the end that says a print, when such a part exists. */
export function basesOf(relations: Relation[], exists: (part: string) => boolean): (part: string) => string {
  const parents = new Map<string, Relation>();
  const isBefore = (a: Relation, b: Relation) =>
    (TYPES.indexOf(a.type) - TYPES.indexOf(b.type) || (a.parent < b.parent ? -1 : 1)) < 0;
  for (const relation of relations) {
    const known = parents.get(relation.child);
    if (TYPES.includes(relation.type) && (!known || isBefore(relation, known))) parents.set(relation.child, relation);
  }
  return (part) => {
    let base = part;
    const seen = new Set([part]);
    for (let hop = 0; hop < HOPS; hop++) {
      const parent = parents.get(base)?.parent;
      if (!parent || seen.has(parent)) break;
      seen.add(parent);
      base = parent;
    }
    if (base !== part) return base;
    const bare = part.replace(PRINT, '');
    return bare && exists(bare) ? bare : part;
  };
}
