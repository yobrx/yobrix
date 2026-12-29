// The drawing of a part of the catalogue: the one of its number, else that of a part it comes from, else that of a simpler number.
import type { Relation } from '../catalogue/bases.ts';

const TYPES = ['P', 'M', 'T', 'A'];
const HOPS = 3;

/** The numbers without what says a print, then without each end that says a variant; `c01` and `c00` are the usual assemblies. */
function simplerNumbers(part: string): string[] {
  const whole = part.toLowerCase();
  let number = whole.replace(/(pr|pat|pb|px|ps|bpr|stk|sticker)\d+.*$/, '');
  const found = [number];
  for (let i = 0; i < 6; i++) {
    const end = /(h\d+|c\d+|[a-z])$/.exec(number);
    if (!end || end.index === 0) break;
    number = number.slice(0, end.index);
    if (end[1].startsWith('c')) found.push(`${number}c01`, `${number}c00`);
    found.push(number);
  }
  return found.filter((one) => one && one !== whole);
}

/** Goes up the relations, one hop after the other, and gives the first parent that has a drawing. */
function drawnParent(part: string, parents: Map<string, Relation[]>, isDrawn: (part: string) => boolean): string | undefined {
  const seen = new Set([part]);
  let from = [part];
  for (let hop = 0; hop < HOPS; hop++) {
    const next: string[] = [];
    for (const type of TYPES)
      for (const { parent } of from.flatMap((one) => (parents.get(one) ?? []).filter((relation) => relation.type === type))) {
        if (seen.has(parent)) continue;
        seen.add(parent);
        if (isDrawn(parent)) return parent;
        next.push(parent);
      }
    from = next;
  }
  return undefined;
}

/** Gives the path of the drawing that stands for a part. */
export function drawingsFor(relations: Relation[], exists: (file: string) => boolean): (part: string) => string | undefined {
  const parents = Map.groupBy(relations, ({ child }) => child);
  const fileOf = (part: string) => `parts/${part.toLowerCase()}.dat`;
  const isDrawn = (part: string) => exists(fileOf(part));
  return (part) => {
    const found = isDrawn(part) ? part : drawnParent(part, parents, isDrawn) ?? simplerNumbers(part).find(isDrawn);
    return found && fileOf(found);
  };
}
