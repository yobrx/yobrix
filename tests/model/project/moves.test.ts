import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makePlan } from '../../../src/model/plan/plan.ts';
import type { Item } from '../../../src/model/plan/types.ts';
import { cellAt, isByHand, madeAnew, movedParts, nameWithoutCode, putAway, swapped } from '../../../src/model/project/moves.ts';
import { type Project, newProject, readProject, writeProject } from '../../../src/model/project/project.ts';
import { box, item, partsIn, piece, place, size, totals } from '../plan/plan.kit.ts';

const items: Item[] = [item('Plates', piece('p', 10, 0.01), piece('q', 10, 0.02)), item('Bricks', piece('b', 10, 0.05, { size: size(40) }))];
const at = (unit: number, container = 'crate') => ({ container, unit, cell: 1 });
const project: Project = {
  ...newProject('Home'),
  containers: [{ ...box('crate', 3, 1), unitNames: { 1: '1 · Plates', 2: 'Bricks' }, unitCodes: { 1: '1', 2: '2', 3: '3' } }, box('small', 1, 0.1, 1, size(20))],
  rules: [place('r1', { parts: ['p', 'q'] }, { container: 'crate', units: [1] }), place('r2', { parts: ['b'] }, { container: 'crate', units: [2] })],
};
const planOf = (one: Project) => makePlan(items, one);
const inside = (one: Project, unit: number, container?: string) => totals(cellAt(planOf(one), at(unit, container))?.items ?? []);
const done = (moved: ReturnType<typeof movedParts>) => {
  assert.ok('project' in moved);
  return moved;
};

test('parts that are moved go there, stay there when the plan is made anew, and nothing else moves', () => {
  const { project: after, left } = done(movedParts(project, planOf(project), { from: at(1), to: at(3), parts: ['q'] }));
  assert.equal(left, 0);
  for (const one of [after, madeAnew(after), readProject(writeProject(after))])
    assert.deepEqual([inside(one, 1), inside(one, 2), inside(one, 3)], [{ p: 10 }, { b: 10 }, { q: 10 }]);
  const back = done(movedParts(after, planOf(after), { from: at(3), to: at(1), parts: ['q'] })).project;
  assert.deepEqual(inside(madeAnew(back), 1), { p: 10, q: 10 });
  assert.deepEqual(back.rules.filter(isByHand).map(({ id }) => id), ['by-hand-crate-1-1']);
});

test('what does not fit is refused, and what has no room stays', () => {
  const plan = planOf(project);
  assert.deepEqual(movedParts(project, plan, { from: at(2), to: at(1, 'small'), parts: ['b'] }), { refused: 'size' });
  const { project: after, left } = done(movedParts(project, plan, { from: at(1), to: at(1, 'small'), parts: ['q'] }));
  assert.equal(left, 7);
  assert.deepEqual([inside(after, 1), inside(after, 1, 'small')], [{ p: 10, q: 7 }, { q: 3 }]);
  assert.deepEqual(movedParts(after, planOf(after), { from: at(1), to: at(1, 'small'), parts: ['q'] }), { refused: 'room' });
  assert.equal(done(movedParts(project, plan, { from: at(1), to: at(1), parts: ['q'] })).project, project);
});

test('two cells give each other what they hold and its name, but keep their codes', () => {
  const { project: after } = done(swapped(project, planOf(project), at(1), at(2)));
  assert.deepEqual([inside(after, 1), inside(after, 2)], [{ b: 10 }, { p: 10, q: 10 }]);
  assert.deepEqual(after.containers[0].unitNames, { 1: '1 · Bricks', 2: '2 · Plates' });
  assert.deepEqual(inside(madeAnew(after), 1), { b: 10 });
  const { project: moved } = done(swapped(after, planOf(after), at(1), at(3)));
  assert.deepEqual(moved.containers[0].unitNames, { 2: '2 · Plates', 3: '3 · Bricks' });
  assert.deepEqual(swapped(project, planOf(project), at(1), at(1, 'small')), { refused: 'room' });
});

test('what is put away stays when the plan is made anew, and the rest is free again', () => {
  const away = putAway(project, planOf(project), at(1), true);
  assert.equal(away.held?.length, 2);
  const other = { ...away, rules: [place('r3', { parts: ['p', 'q', 'b'] }, { container: 'crate', units: [3] })] };
  assert.deepEqual([inside(other, 1), inside(other, 2)], [{ p: 10, q: 10 }, { b: 10 }]);
  assert.deepEqual([inside(madeAnew(other), 1), inside(madeAnew(other), 3)], [{ p: 10, q: 10 }, { b: 10 }]);
  const not = putAway(other, planOf(other), at(1), false);
  assert.equal(madeAnew(not).held, undefined);
  assert.deepEqual(partsIn(cellAt(planOf(madeAnew(not)), at(3)) ?? { items: [] }).sort(), ['b', 'p', 'q']);
});

test('a name is told without its code', () => {
  assert.deepEqual(['A1 · Plates', 'A1', 'Plates', 'A10 · Plates'].map((name) => nameWithoutCode(name, 'A1')), ['Plates', '', 'Plates', 'A10 · Plates']);
});
