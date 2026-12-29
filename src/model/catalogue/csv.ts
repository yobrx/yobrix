// The files of Rebrickable: text with commas, whose first line names the columns.

/** Cuts a line; a field in quotes may hold commas, and a quote written twice. */
function fieldsOf(line: string): string[] {
  if (!line.includes('"')) return line.split(',');
  const fields: string[] = [];
  const field = /(?:"((?:[^"]|"")*)"|([^,]*))(?:,|$)/y;
  while (field.lastIndex <= line.length) {
    const [whole, quoted, bare] = field.exec(line) ?? [''];
    fields.push(quoted?.replaceAll('""', '"') ?? bare ?? '');
    if (!whole.endsWith(',')) break;
  }
  return fields;
}

/** The end of a line that is not within quotes. They are looked for in the line only: most files have none, over millions of lines. */
function endOfLine(text: string, from: number): number {
  let isQuoted = false;
  for (let at = from; ;) {
    const end = text.indexOf('\n', at);
    if (end < 0) return text.length;
    const line = text.slice(at, end);
    if (line.includes('"') && line.split('"').length % 2 === 0) isQuoted = !isQuoted;
    if (!isQuoted) return end;
    at = end + 1;
  }
}

/** The lines of a file, with the columns asked for, in this order. Fails when one is missing: the file is no longer what it was. */
export function* rowsOf(text: string, file: string, columns: string[]): Generator<string[]> {
  let at = text.startsWith('\uFEFF') ? 1 : 0;
  let places: number[] | undefined;
  while (at < text.length) {
    const end = endOfLine(text, at);
    const line = text.slice(at, end).replace(/\r$/, '');
    at = end + 1;
    if (!line) continue;
    const fields = fieldsOf(line);
    if (places) {
      yield places.map((place) => fields[place] ?? '');
      continue;
    }
    const missing = columns.filter((column) => !fields.includes(column));
    if (missing.length) throw new Error(`${file}: no column ${missing.join(', ')}`);
    places = columns.map((column) => fields.indexOf(column));
  }
}
