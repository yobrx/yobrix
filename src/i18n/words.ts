// Says a key in a language, with its places filled.
import { type Key, type Words, en } from '../lang/en.ts';
import { fr } from '../lang/fr.ts';

export const LANGUAGES = { en, fr } satisfies Record<string, Words>;
export type { Key };
export type Language = keyof typeof LANGUAGES;
export type Say = (key: Key, places?: Record<string, string | number>) => string;

/** The first language we have among those wished for, as `fr_FR.UTF-8` or `fr-CA`; English otherwise. */
export function languageOf(...wished: (string | undefined)[]): Language {
  const short = wished.map((one) => one?.slice(0, 2).toLowerCase()).find((one) => one === 'en' || one === 'fr');
  return short ?? 'en';
}

/** Numbers are written as the language does, with one decimal, or two where the text says `{name:exact}`. */
export function sayIn(language: Language): Say {
  const written = new Intl.NumberFormat(language, { maximumFractionDigits: 1 });
  const exact = new Intl.NumberFormat(language, { maximumFractionDigits: 2 });
  return (key, places = {}) => LANGUAGES[language][key].replace(/\{(\w+)(:exact)?\}/g, (whole, name: string, isExact?: string) => {
    const value = places[name];
    return value === undefined ? whole : typeof value === 'number' ? (isExact ? exact : written).format(value) : value;
  });
}
