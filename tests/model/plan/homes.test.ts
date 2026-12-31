// Where a part goes: its cells, or that of those like it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { homesOf } from '../../../src/model/plan/homes.ts';
import { makePlan } from '../../../src/model/plan/plan.ts';
import { newProject } from '../../../src/model/project/project.ts';
import { smallCatalogue } from '../catalogue/catalogue.kit.ts';
import { box, item, piece, place, size } from './plan.kit.ts';

test('a part of the plan is in its cells, another goes with those like it, and one that nobody knows is nowhere', async () => {
  const project = {
    ...newProject('Home'), containers: [box('crate', 2, 1)],
    rules: [place('r1', { parts: ['3001'] }, { container: 'crate', units: [1] }), place('r2', { parts: ['3024'] }, { container: 'crate', units: [2] })],
  };
  const sized = (part: string) => piece(part, 10, 0.01, { size: size(8) });
  const plan = makePlan([item('Bricks', sized('3001')), item('Plates', sized('3024'))], project);
  const homes = homesOf({ project, plan, catalogue: await smallCatalogue() });
  assert.deepEqual(['3001', '3024', '3024pr1', 'lost'].map((part) => [homes.isKnown(part), homes.placesOf(part).length, homes.homeOf(part)?.unit]),
    [[true, 1, 1], [true, 1, 2], [false, 0, 2], [false, 0, undefined]]);
});
