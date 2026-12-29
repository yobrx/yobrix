import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { type Project, cellName, newProject, readProject, unitName, writeProject } from '../../../src/model/project/project.ts';
import { ProjectError } from '../../../src/model/project/reader.ts';
import { box, place, size } from '../plan/plan.kit.ts';

const full: Project = {
  ...newProject('All'),
  sets: [{ number: '10-1', quantity: 2, isBuilt: true, withSpares: false }],
  containers: [
    { ...box('a', 2, 1.5, 3, size(9)), unitsAside: [2], cellsAside: ['1.2'], unitNames: { 1: 'Top' }, cellNames: { '1.1': 'Wheels' } },
    { ...box('b', 1, 2), aside: true },
  ],
  rules: [
    place('r', { categories: ['X'], parts: ['1'], word: 'w', within: size(5) }, { container: 'a', units: [1], cells: [2] }, { only: true }),
    { id: 'f', on: true, kind: 'figures', container: 'a' },
    { id: 's', on: false, kind: 'small' },
  ],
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
  assert.equal(fault((one) => ({ ...one, yobrix: 2 })), 'newer yobrix');
  for (const text of ['', '[]', '{}']) assert.throws(() => readProject(text), { fault: 'json' });
});

test('a unit and a cell have the name they were given, else a number when there are several', () => {
  const [a, b] = full.containers;
  assert.deepEqual([unitName(a, 1), unitName(a, 2), unitName(b, 1)], ['Top', 'a 2', 'b']);
  assert.deepEqual([cellName(a, 1, 1), cellName(a, 1, 2), cellName(b, 1, 1)], ['Wheels', '2', '']);
});
