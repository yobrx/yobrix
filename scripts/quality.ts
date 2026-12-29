// What the limits of the code hold back, and how near the rest is.
//   node scripts/quality.ts          the largest of each, and what is over its limit
//   node scripts/quality.ts lower    writes in the list what got smaller; it never writes what got bigger
import { readFileSync, writeFileSync } from 'node:fs';
import { better, over, worse } from './quality/found.ts';
import { KNOWN, type Known, repository, rules } from './quality/rules.ts';

const known = JSON.parse(readFileSync(KNOWN, 'utf8')) as Known;
const all = rules(repository());

if (process.argv[2] === 'lower') {
  const lowered: Known = {};
  for (const rule of all) {
    const changed = new Map(better(rule, known).map(({ key, before, now }) => {
      console.log(`${rule.name}: ${key}, ${before} → ${now}`);
      return [key, now];
    }));
    const kept = Object.entries(known[rule.name] ?? {}).map(([key, before]) => [key, changed.get(key) ?? before] as const)
      .filter(([, size]) => size);
    if (kept.length) lowered[rule.name] = Object.fromEntries(kept);
  }
  writeFileSync(KNOWN, `${JSON.stringify(lowered, null, 2)}\n`);
} else
  for (const rule of all) {
    const news = worse(rule, known).length;
    console.log(`\n${rule.name}: ${rule.most} ${rule.counts} at most, ${over(rule).size} over it, ${news} of them new`);
    for (const { at, key, size } of [...rule.found].sort((a, b) => b.size - a.size).slice(0, 5)) console.log(`  ${size}  ${at}  ${key}`);
  }
