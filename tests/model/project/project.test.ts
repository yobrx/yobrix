import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nameOfCell, unitName } from '../../../src/model/containers/names.ts';
import { type Project, newProject, readProject, writeProject } from '../../../src/model/project/project.ts';
import { ProjectError } from '../../../src/model/project/reader.ts';
import { box, place, size } from '../plan/plan.kit.ts';

const full: Project = {
  ...newProject('All'),
  sets: [{ number: '10-1', quantity: 2, isBuilt: true, withSpares: false }],
  containers: [
    { ...box('a', 2, 1.5, 3, size(9)), unitsAside: [2], cellsAside: ['1.2'], unitNames: { 1: 'Top' }, cellNames: { '1.1': 'Wheels' },
      removable: true, walls: [2], joined: ['1.1'], top: { length: 9, width: 8, height: 7 }, layout: '3', unitCodes: { 1: 'A' }, cellCodes: { '1.1': 'A1' },
      marks: { 1: { colour: 'blue', symbol: 'wheel', shade: 2, isPale: true } } },
    { ...box('b', 1, 2), aside: true, packedIn: { 1: { container: 'a', unit: 2 } } },
  ],
  rules: [
    place('r', { categories: ['X'], parts: ['1'], word: 'w', within: size(5) }, { container: 'a', units: [1], cells: [2] }, { only: true }),
    { id: 'f', on: true, kind: 'figures', container: 'a', isShared: true },
    { id: 's', on: false, kind: 'small' },
  ],
  families: { commonFrom: 25, commonUpTo: 2, common: 'a', boxes: 'b', bulk: 'b', moved: { Rock: 'bricks' } },
  labels: { paper: 'A3', margin: 5, play: 2, withBadge: false, withQuantities: true, faces: { a: { top: 'both', floor: 'title' }, b: {} } },
};

test('a project that is written is read again as it was', () => {
  assert.deepEqual(readProject(writeProject(full)), full);
  assert.deepEqual(readProject(writeProject(newProject('New'))), newProject('New'));
  assert.equal(readProject(readFileSync('examples/shelf.yobrix.json', 'utf8')).name, 'A shelf');
});

test('what is wrong is told with its place', () => {
  const fault = (change: (project: Project) => unknown) => {
    try {
      readProject(JSON.stringify({ yobrix: 1, ...change(structuredClone(full)) as object }));
    } catch (error) {
      if (error instanceof ProjectError) return `${error.fault} ${error.where}`;
      throw error;
    }
    return 'nothing';
  };
  assert.equal(fault((one) => one), 'nothing');
  assert.equal(fault((one) => ({ ...one, fill: 2 })), 'field fill');
  assert.equal(fault((one) => { one.containers[1].count = 1.5; return one; }), 'field containers[1].count');
  assert.equal(fault((one) => { one.containers[1].id = 'a'; return one; }), 'twice containers "a"');
  assert.equal(fault((one) => ({ ...one, rules: [{ id: 'r', on: true, kind: 'other' }] })), 'field rules[0].kind');
  assert.equal(fault((one) => ({ ...one, rules: [{ id: 'r', on: true, kind: 'place', match: {} }] })), 'field rules[0].target');
  assert.equal(fault((one) => ({ ...one, sets: {} })), 'field sets');
  assert.equal(fault((one) => ({ ...one, families: { commonFrom: 25, commonUpTo: 2, moved: { Rock: 'x' } } })), 'field families.moved.Rock');
  assert.equal(fault((one) => ({ ...one, labels: { faces: { a: { top: 'x' } } } })), 'field labels.faces.a.top');
  assert.equal(fault((one) => ({ ...one, labels: { margin: 99 } })), 'field labels.margin');
  assert.equal(fault((one) => { one.containers[0].layout = '2'; return one; }), 'field containers[0].layout');
  assert.equal(fault((one) => ({ ...one, yobrix: 2 })), 'newer yobrix');
  for (const text of ['', '[]', '{}']) assert.throws(() => readProject(text), { fault: 'json' });
});

test('a unit and a cell have the name they were given, else a number when there are several', () => {
  const [a, b] = full.containers;
  const one = (cell: number, span = 1) => ({ unit: 1, cell, span });
  assert.deepEqual([unitName(a, 1), unitName(a, 2), unitName(b, 1)], ['Top', 'a 2', 'b']);
  assert.deepEqual([nameOfCell(a, one(1)), nameOfCell(a, one(2)), nameOfCell(b, one(1))], ['Wheels', '2', '']);
  assert.deepEqual([nameOfCell(a, one(1, 2)), nameOfCell(a, one(2, 2))], ['Wheels', '2 + 3']);
});
