// The words that a person types, and what the catalogue, in English, says for them.
import type { Say } from '../i18n/words.ts';
import { type OtherWords, plain, singular } from '../model/parts/find.ts';

const listed = (text: string): string[] => text.split(',').map((one) => one.trim());

export function otherWords(say: Say): OtherWords {
  const lines = say('search.words').split('\n').map((line) => line.split('=').map(listed));
  return {
    meanings: new Map(lines.flatMap(([typed, said]) => typed.map((one): [string, string[]] => [singular(one), said]))),
    small: new Set(listed(plain(say('search.small')).replaceAll('’', "'"))),
  };
}
