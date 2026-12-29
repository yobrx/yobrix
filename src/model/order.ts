// The order of what the catalogue names. It never follows the language of the interface: the numbers of the boxes come from it, and a label
// that is already printed must stay true.
const names = new Intl.Collator('en');
const numbers = new Intl.Collator('en', { numeric: true });

export const compareNames = (a: string, b: string): number => names.compare(a, b);
/** For the numbers of parts, as a person counts: 3001, 3020, 32062. */
export const compareNumbers = (a: string, b: string): number => numbers.compare(a, b);

/** Compares two lists place by place: the first difference decides. */
export function compareRanks(a: number[], b: number[]): number {
  const at = a.findIndex((one, i) => one !== b[i]);
  return at < 0 ? 0 : a[at] - b[at];
}
