// The small choices of a person, that the browser keeps: the language, light or dark, what is shown.
const nameOf = (name: string): string => `yobrix ${name}`;

/** A browser may refuse to keep anything: the page works all the same. */
export function choice(name: string): string | null {
  try {
    return localStorage.getItem(nameOf(name));
  } catch {
    return null;
  }
}

export function choose(name: string, value: string): void {
  try {
    localStorage.setItem(nameOf(name), value);
  } catch { /* It is only forgotten when the page closes. */ }
}
