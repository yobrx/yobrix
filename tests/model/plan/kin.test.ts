import assert from 'node:assert/strict';
import { test } from 'node:test';
import { heldOf } from '../../../src/model/plan/held.ts';
import { placesOf } from '../../../src/model/plan/places.ts';
import { makePlan } from '../../../src/model/plan/plan.ts';
import type { Item } from '../../../src/model/plan/types.ts';
import { cellAt, madeAnew, movedParts } from '../../../src/model/project/moves.ts';
import { type Project, newProject } from '../../../src/model/project/project.ts';
import { box, item, partsIn, piece, place, size } from './plan.kit.ts';

const sized = (part: string, quantity = 10) => piece(part, quantity, 0.01, { size: size(8) });
const unsized = (part: string, base = part) => piece(part, 2, 0, { base });
const known: Item[] = [
  item('Plates', sized('p1'), sized('p2')), item('Tiles', sized('t1')), item('Bricks', sized('b1')), item('Animals / Creatures', sized('dog')),
];
const guests: Item[] = [
  item('Tiles', unsized('t1pr1', 't1')), item('Plates', unsized('p9')), item('Rock', unsized('rock')), item('Electronics', unsized('motor')),
  item('Bricks', unsized('b9')),
];
const project: Project = {
  ...newProject('Home'), containers: [box('crate', 5, 1)],
  rules: [
    place('r1', { parts: ['p1', 'p2'] }, { container: 'crate', units: [1] }), place('r2', { parts: ['t1'] }, { container: 'crate', units: [2] }),
    place('r3', { parts: ['b9', 'b1'] }, { container: 'crate', units: [3] }), place('r4', { parts: ['dog'] }, { container: 'crate', units: [4] }),
  ],
};
const all = [...known, ...guests];
const plan = makePlan(all, project);
const unitsOf = (part: string, one = plan) => (placesOf(one).get(part) ?? []).map(({ unit }) => unit);

test('a part without a size goes with its variants, where its rule says, with its category, or with its family', () => {
  assert.deepEqual(['t1pr1', 'b9', 'p9', 'rock'].map((part) => unitsOf(part)), [[2], [3], [1], [4]]);
  assert.deepEqual(unitsOf('motor'), [], 'nothing is like it');
  assert.deepEqual(plan.unplaced, [], 'and no box is to buy for it');
});

test('it takes no room, and moves nothing', () => {
  const without = makePlan(known, project);
  const added = partsIn({ items: guests });
  const seen = ({ cells }: typeof plan) => cells.map((cell) => [cell.used, partsIn(cell).filter((part) => !added.includes(part))]);
  assert.deepEqual(seen(plan), seen(without));
  assert.deepEqual([plan.needed, plan.containers], [without.needed, without.containers]);
});

test('it is kept where it is, and goes where a hand takes it', () => {
  const held = makePlan(all, { ...project, held: heldOf(plan) });
  for (const part of partsIn({ items: all })) assert.deepEqual(unitsOf(part, held), unitsOf(part), part);
  const at = (unit: number) => ({ container: 'crate', unit, cell: 1 });
  const moved = movedParts(project, plan, { from: at(4), to: at(5), parts: ['rock'] });
  assert.ok('project' in moved);
  assert.deepEqual([unitsOf('rock', makePlan(all, moved.project)), unitsOf('rock', makePlan(all, madeAnew({ ...moved.project, held: undefined })))], [[5], [5]]);
  assert.equal(cellAt(makePlan(all, moved.project), at(5))?.used, 0);
});
