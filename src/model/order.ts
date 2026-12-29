// The order of what the catalogue names. It never follows the language of the interface: the numbers of the boxes come from it, and a label
// that is already printed must stay true.
const names = new Intl.Collator('en');

export const compareNames = (a: string, b: string): number => names.compare(a, b);
