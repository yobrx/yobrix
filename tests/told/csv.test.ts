import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sayIn } from '../../src/i18n/words.ts';
import { newProject } from '../../src/model/project/project.ts';
import { csvByNumber } from '../../src/told/csv.ts';

test('a spreadsheet reads a name as it is, and never runs it', () => {
  const lines = [{ part: '1', name: 'Tile, "round"', now: 2, all: 3, places: [] }, { part: '2', name: '=1+1', now: 0, all: 1, places: [] }];
  const [, ...rows] = csvByNumber(lines, newProject('Mine'), sayIn('en')).trimEnd().split('\n');
  assert.deepEqual(rows, ['1,"Tile, ""round""",2,3,', "2,'=1+1,0,1,"]);
});
