/** What a rule of the quality finds. */
export type Found = {
  /** What it is about, that stays the same when lines move: a file, a function in a file, two files. */
  key: string;
  /** `file:line`. */
  at: string;
  size: number;
  /** What helps to see it, added to the message. */
  more?: string;
};

export type Rule = {
  name: string;
  /** What `size` counts, and the most there can be of it. */
  counts: string;
  most: number;
  /** What to do about one that is over. */
  instead: string;
  found: Found[];
};

/** What was already over its limit when the rule came, with how much: by rule, then by key. */
export type Known = { [rule: string]: { [key: string]: number } };

/** What is over the limit of a rule. Two things of one name are one entry, so that a new one cannot hide behind another. */
export function over({ found, most }: Rule): Map<string, Found> {
  const all = new Map<string, Found>();
  for (const one of found.filter(({ size }) => size > most)) {
    const same = all.get(one.key);
    const more = [same?.more, `and ${one.at}`, one.more].filter(Boolean).join(' ');
    all.set(one.key, same ? { ...same, size: same.size + one.size, more } : one);
  }
  return all;
}

/** What is worse than what is known. */
export const worse = (rule: Rule, known: Known): string[] => [...over(rule)].flatMap(([key, { at, size, more }]) => {
  const before = known[rule.name]?.[key];
  if (before !== undefined && size <= before) return [];
  const file = at.split(':')[0];
  // The file is already said.
  const who = key.startsWith(`${file} `) ? `${key.slice(file.length + 1)}: ` : '';
  return [`${at} ${who}${size} ${rule.counts}, ${before ?? rule.most} at most${more ? ` (${more})` : ''}`];
});

/** The entries that say more than what there is: `now` is 0 when nothing is left to say. */
export const better = (rule: Rule, known: Known): { key: string; before: number; now: number }[] => {
  const all = over(rule);
  return Object.entries(known[rule.name] ?? {}).map(([key, before]) => ({ key, before, now: all.get(key)?.size ?? 0 }))
    .filter(({ before, now }) => now < before);
};
