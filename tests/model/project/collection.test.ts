import assert from 'node:assert/strict';
import { test } from 'node:test';
import { collectionOf } from '../../../src/model/project/collection.ts';
import { inMode, newProject, readProject, writeProject } from '../../../src/model/project/project.ts';
import { withContainer, withSets } from '../../../src/model/project/changes.ts';
import { itemsOf } from '../../../src/model/plan/items.ts';
import { makePlan } from '../../../src/model/plan/plan.ts';
import { smallCatalogue } from '../catalogue/catalogue.kit.ts';

const catalogue = await smallCatalogue();
// The sets of the small catalogue are too old and too small to be usual ones.
Object.assign(catalogue, { usual: () => Promise.resolve([0, 600_000, 1, 400_000]) });
const crate = { name: 'Crate', count: 2, cells: 1, litres: 2, inside: null };
const countOf = async (project: Parameters<typeof collectionOf>[0]) =>
  (await collectionOf(project, catalogue)).parts.reduce((sum, { quantity }) => sum + quantity, 0);

test('for parents, boxes are enough: the usual parts fill some of them, and all have their place', async () => {
  const blank = inMode(newProject('Ours'), 'parents');
  assert.equal(await countOf(blank), 0);
  const project = withContainer(blank, crate);
  const { parts } = await collectionOf(project, catalogue);
  assert.deepEqual(parts.map(({ number }) => number), ['3001', '3024']);
  const plan = makePlan(itemsOf(parts, project.grouping), project);
  assert.deepEqual(plan.unplaced, []);
  assert.ok(plan.needed > plan.capacity / 2);
});

test('the parts of the sets come first, and the usual ones take what is left', async () => {
  const project = withContainer(withSets(inMode(newProject('Ours'), 'parents'), ['10-1']), crate);
  const own = await countOf({ ...project, withUsual: false });
  assert.ok(await countOf(project) > own);
  assert.equal(await countOf({ ...project, containers: [] }), own);
});

test('the mode is kept in the file, and changing it changes nothing else', () => {
  const project = withContainer(newProject('Ours'), crate);
  assert.equal(project.mode, undefined);
  const parents = inMode(project, 'parents');
  assert.deepEqual(parents, { ...project, mode: 'parents' });
  assert.deepEqual(readProject(writeProject(parents)), parents);
  assert.deepEqual(readProject(writeProject(inMode(newProject('Ours'), 'parents'))).withUsual, true);
  assert.throws(() => readProject(writeProject(project).replace('"name"', '"mode": "robots", "name"')), /mode/);
  // Nothing is in it yet: it is as if one had chosen the other from the start.
  assert.equal(inMode(inMode(newProject('Ours'), 'parents'), 'collector').withUsual, undefined);
});
