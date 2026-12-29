// Reads the containers of a project. What is not said is left out: a file only holds what a person chose.
import { type Container, type Size, type UnitPlace } from '../containers/containers.ts';
import { spotsIn } from '../containers/layout.ts';
import { COLOURS, type Mark, SHADES, SYMBOLS } from '../containers/marks.ts';
import type { Reader } from './reader.ts';

const LONGEST = 5000;
const MOST_UNITS = 1000;

export const sizeOf = (reader: Reader): Size =>
  ({ length: reader.number('length', 0, LONGEST), width: reader.number('width', 0, LONGEST), height: reader.number('height', 0, LONGEST) });

const placeOf = (reader: Reader): UnitPlace => ({ container: reader.text('container'), unit: reader.whole('unit', 1, MOST_UNITS) });

function markOf(reader: Reader): Mark {
  const mark: Mark = {};
  if (reader.has('colour')) mark.colour = reader.oneOf('colour', [...COLOURS]);
  if (reader.has('symbol')) mark.symbol = reader.oneOf('symbol', [...SYMBOLS]);
  if (reader.has('shade')) mark.shade = reader.whole('shade', 1, SHADES);
  if (reader.truth('isPale')) mark.isPale = true;
  return mark;
}

/** Something for each unit, by its number. */
const eachOf = <T>(reader: Reader, read: (one: Reader) => T): Record<string, T> =>
  Object.fromEntries(reader.names().map((name) => [name, read(reader.inner(name))]));

/** What is seen of it, and that no plan depends on. */
function looksOf(reader: Reader, cells: number): Partial<Container> {
  const looks: Partial<Container> = {};
  for (const name of ['unitNames', 'cellNames', 'unitCodes', 'cellCodes', 'autoNames'] as const) {
    const names = reader.textByName(name);
    if (names) looks[name] = names;
  }
  const [top, marks] = [reader.maybe('top'), reader.maybe('marks')];
  if (top) {
    looks.top = { length: top.number('length', 0, LONGEST), width: top.number('width', 0, LONGEST) };
    if (top.has('height')) looks.top.height = top.number('height', 0, LONGEST);
  }
  if (marks) looks.marks = eachOf(marks, markOf);
  if (reader.has('layout')) looks.layout = reader.textThat('layout', (text) => spotsIn(text, cells) !== null);
  return looks;
}

export function containerOf(reader: Reader): Container {
  const [count, cells] = [reader.whole('count', 0, MOST_UNITS), reader.whole('cells', 1, 500)];
  const inside = reader.maybe('inside');
  const container: Container = {
    id: reader.text('id'),
    name: reader.text('name'),
    count,
    cells,
    litres: reader.number('litres', 0, 10_000),
    inside: inside && sizeOf(inside),
    ...looksOf(reader, cells),
  };
  if (reader.truth('aside')) container.aside = true;
  if (reader.truth('removable')) container.removable = true;
  for (const name of ['unitsAside', 'walls'] as const) {
    const numbers = reader.wholes(name);
    if (numbers.length) container[name] = numbers;
  }
  for (const name of ['cellsAside', 'joined'] as const) {
    const cellsNamed = reader.texts(name);
    if (cellsNamed.length) container[name] = cellsNamed;
  }
  const packedIn = reader.maybe('packedIn');
  if (packedIn) container.packedIn = eachOf(packedIn, placeOf);
  return container;
}
