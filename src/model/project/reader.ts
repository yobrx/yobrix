// Reads what comes from outside, field by field, and says where it goes wrong.

/** `json`: not a file of ours; `field`: missing or not what it should be; `twice`: the same id twice; `newer`: from a later YoBriX. */
export type ProjectFault = 'json' | 'field' | 'twice' | 'newer';

export class ProjectError extends Error {
  readonly fault: ProjectFault;
  /** The way to it: `containers[2].count`. */
  readonly where: string;

  constructor(fault: ProjectFault, where: string) {
    super(`${fault}: ${where}`);
    this.fault = fault;
    this.where = where;
  }
}

type Fields = Record<string, unknown>;
const isFields = (one: unknown): one is Fields => typeof one === 'object' && one !== null && !Array.isArray(one);

export class Reader {
  readonly #fields: Fields;
  readonly #where: string;

  constructor(fields: unknown, where: string) {
    if (!isFields(fields)) throw new ProjectError('field', where);
    this.#fields = fields;
    this.#where = where;
  }

  #way(name: string): string {
    return this.#where ? `${this.#where}.${name}` : name;
  }

  #check<T>(name: string, is: (value: unknown) => value is T): T {
    const value = this.#fields[name];
    if (!is(value)) throw new ProjectError('field', this.#way(name));
    return value;
  }

  /** Whether something is said there; null says nothing. */
  has(name: string): boolean {
    return (this.#fields[name] ?? null) !== null;
  }

  text(name: string): string {
    return this.#check(name, (value): value is string => typeof value === 'string' && value.trim() !== '');
  }

  textThat(name: string, isRight: (text: string) => boolean): string {
    return this.#check(name, (value): value is string => typeof value === 'string' && isRight(value));
  }

  number(name: string, least: number, most: number): number {
    return this.#check(name, (value): value is number => typeof value === 'number' && value >= least && value <= most);
  }

  whole(name: string, least: number, most: number): number {
    return this.#check(name, (value): value is number => Number.isInteger(value) && Number(value) >= least && Number(value) <= most);
  }

  /** No when nothing is said. */
  truth(name: string): boolean {
    return this.has(name) && this.#check(name, (value) => typeof value === 'boolean');
  }

  oneOf<T extends string>(name: string, choices: T[]): T {
    return this.#check(name, (value): value is T => choices.some((choice) => choice === value));
  }

  /** Empty when nothing is said, as those below. */
  texts(name: string): string[] {
    return this.has(name) ? this.#check(name, (value) => Array.isArray(value) && value.every((one) => typeof one === 'string')) : [];
  }

  wholes(name: string): number[] {
    return this.has(name)
      ? this.#check(name, (value): value is number[] => Array.isArray(value) && value.every((one) => Number.isInteger(one) && one >= 1))
      : [];
  }

  /** Points, or what has more numbers than two. */
  points(name: string): number[][] {
    return this.#check(name, (value): value is number[][] => Array.isArray(value)
      && value.every((one) => Array.isArray(one) && one.length >= 2 && one.every((number) => Number.isFinite(number))));
  }

  textByName(name: string): Record<string, string> | null {
    if (!this.has(name)) return null;
    return this.#check(name, (value): value is Record<string, string> =>
      isFields(value) && Object.values(value).every((one) => typeof one === 'string'));
  }

  /** The names of all its fields. */
  names(): string[] {
    return Object.keys(this.#fields);
  }

  /** Fails when a field is called otherwise. */
  namesAmong(names: readonly string[]): void {
    const other = this.names().find((name) => !names.includes(name));
    if (other !== undefined) throw new ProjectError('field', this.#way(other));
  }

  inner(name: string): Reader {
    return new Reader(this.#fields[name], this.#way(name));
  }

  maybe(name: string): Reader | null {
    return this.has(name) ? this.inner(name) : null;
  }

  list(name: string): Reader[] {
    return this.#check(name, Array.isArray).map((one, i) => new Reader(one, `${this.#way(name)}[${i}]`));
  }
}

export function readerOf(text: string): Reader {
  let whole: unknown;
  try {
    whole = JSON.parse(text);
  } catch {
    throw new ProjectError('json', '');
  }
  if (!isFields(whole) || !('yobrix' in whole)) throw new ProjectError('json', '');
  return new Reader(whole, '');
}
