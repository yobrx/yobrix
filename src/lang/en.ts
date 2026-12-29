// The words of YoBriX in English. The other languages have the same keys and the same places to fill: tests/i18n/words.test.ts checks it.
export const en = {
  'usage': `yobrix catalogue [--to folder] [--from folder]
    makes the catalogue of sets and parts, from the files of Rebrickable and LDraw
yobrix plan <project> [--catalogue folder]
    says what goes in each cell
yobrix where <project> <part> [--catalogue folder]
    says where a part goes
yobrix new <project>
    writes an empty project

The language follows the computer; YOBRIX_LANG=fr or en sets it.`,
  'catalogue.missing': 'There is no catalogue in {folder}. Make it with: yobrix catalogue',
  'catalogue.download': '{file}: downloading it from {from}',
  'catalogue.refused': '{file} cannot be downloaded from {from}: {why}',
  'catalogue.sources': 'Reading the drawings of LDraw',
  'catalogue.measured': '{measured} parts measured out of {parts}',
  'catalogue.done': 'The catalogue is in {folder}: {sets} sets, {parts} parts, {size} MB',
  'catalogue.credit': 'Sets and parts: Rebrickable. Measures: from the LDraw parts library, CC BY 2.0 / 4.0.',
  'project.exists': '{file} is already there: nothing is written',
  'project.written': 'Written: {file}',
  'project.unreadable': '{file} cannot be read: {why}',
  'project.json': '{file} is not a project of YoBriX',
  'project.field': '{file}: {where} is missing, or is not what it should be',
  'project.twice': '{file}: the same id is there twice, in {where}',
  'project.newer': '{file} comes from a later version of YoBriX',
  'plan.sets': '{pieces} pieces to sort, {parts} different parts, {litres} litres',
  'plan.unknown': 'Not in the catalogue: {sets}',
  'plan.cell': '{unit}, cell {cell}',
  'plan.contents': '{pieces} pieces, {share} % full',
  'plan.empty': 'Empty: {count}',
  'plan.unplaced': 'No room for {pieces} pieces: {items}',
  'plan.buy': 'To buy, one or the other: {choices}',
  'plan.partitions': 'Partitions to take out, after: {cells}',
  'plan.needs': 'To mix nothing: {needs}',
  'plan.need': '{takes} × {container} (you have {has})',
  'plan.overpacked': 'The boxes packed in it do not seem to go in: {units}',
  'plan.unmeasured': '{parts} parts have no known size, and are in no cell: {pieces} pieces',
  'where.unknown': 'The catalogue does not know part {part}',
  'where.nowhere': '{part} {name}: not in this plan',
  'where.here': '{part} {name}: {places}',
};

export type Key = keyof typeof en;
export type Words = Record<Key, string>;
