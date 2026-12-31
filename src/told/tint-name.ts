// The name of a colour of the catalogue, which is in English, in the language of a person.
import type { Say } from '../i18n/words.ts';
import type { Catalogue } from '../model/catalogue/catalogue.ts';

const read = new WeakMap<Say, Map<string, string>>();

export function tintName(colour: number, { colours }: Pick<Catalogue, 'colours'>, say: Say): string {
  const name = colours.get(colour)?.name ?? String(colour);
  const known = read.get(say) ?? new Map(say('tint.names').split('\n').map((line) => line.split(' = ') as [string, string]));
  read.set(say, known);
  return known.get(name) ?? name;
}
