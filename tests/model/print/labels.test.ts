import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxPlanOf, halvesOf } from '../../../src/model/print/box-plan.ts';
import { contentsOf } from '../../../src/model/print/contents.ts';
import { areaOf, missingFor } from '../../../src/model/print/faces.ts';
import { type LabelSheet, labelSheets, placeOf } from '../../../src/model/print/labels.ts';
import { packed } from '../../../src/model/print/pack.ts';
import { type LabelSettings, presetOf, settingsOf } from '../../../src/model/print/settings.ts';
import { all, bag, crate, now, plan } from './print.kit.ts';

const { filled } = contentsOf(plan, { rules: [] }, now, all);
const sheets = (chosen: Partial<LabelSettings> = {}, containers = [crate, bag]) =>
  labelSheets(plan, filled, containers, settingsOf(chosen));
const told = (list: LabelSheet[]) => list.map(({ laid }) => laid.map(({ label, x, y }) =>
  `${label.container.id}${label.filled ? ` ${label.unit}.${label.filled.cell.cell}` : ''} ${label.face} ${x},${y}`));

test('each face has its size, or says what is not known', () => {
  assert.deepEqual(areaOf('floor', crate, 2, 1), { width: 100, height: 40 }, 'two cells that are one have one label');
  assert.deepEqual(areaOf('wallLeft', crate, 1, 1), { width: 38, height: 28 });
  assert.deepEqual([areaOf('front', crate, 1, 1), areaOf('left', crate, 1, 1)], [{ width: 110, height: 35 }, { width: 90, height: 35 }]);
  assert.deepEqual([areaOf('top', crate, 1, 1), areaOf('lid', crate, 1, 1)], [{ width: 110, height: 90 }, { width: 108, height: 88 }]);
  assert.deepEqual(areaOf('floor', bag, 1, 1), { width: 297, height: 210 });
  assert.deepEqual([missingFor('top', bag), missingFor('wallBack', bag), missingFor('back', { top: { length: 1, width: 1 }, inside: null })],
    ['outside', 'inside', 'height']);
});

test('without any choice, the bottom of each cell that is not empty has its label, one after the other', () => {
  assert.deepEqual(told(sheets()), [['case 1.1 floor 0,0', 'case 1.3 floor 100,0'], ['bag 1.1 floor 0,0']]);
  const [first, second] = sheets();
  assert.deepEqual([first.size, first.margin], [{ width: 210, height: 297 }, 8]);
  assert.deepEqual([second.isTooLarge, second.size], [true, { width: 297, height: 210 }]);
  assert.equal(sheets({ withEmpty: true })[0].laid.length, 3);
  assert.equal(sheets({ onePerPage: true }).length, 3);
});

test('the parts of the sets that stay built can be left out', () => {
  const partsIn = (withBuilt: boolean) => sheets({ withBuilt })[1].laid[0].label.parts.map((one) => one.part);
  assert.deepEqual([partsIn(true), partsIn(false)], [['3001', '3001pr1', '3001pr2'], ['3001', '3001pr1']]);
});

test('the faces are chosen for each box, and those of one kind follow each other', () => {
  const chosen = sheets({ faces: { case: { wallFront: 'title', top: 'both' }, bag: {} } });
  assert.deepEqual(told(chosen), [['case top 0,0', 'case 1.1 wallFront 0,95', 'case 1.3 wallFront 98,95']]);
  const [{ label }] = chosen[0].laid;
  assert.deepEqual([label.isNoted, placeOf(label), label.plan?.spots.length, label.parts.length], [true, { width: 110, height: 95 }, 2, 5]);
  assert.equal(sheets({ withPlan: false, faces: { case: { top: 'both' } } })[0].laid[0].label.plan, null);
});

test('a label that only holds on its side is turned, and a plan that is too large is cut in two', () => {
  const long = { ...crate, top: { length: 250, width: 90, height: 35 } };
  const [turned] = sheets({ faces: { case: { front: 'title' } } }, [long]);
  assert.deepEqual([turned.laid[0].label.isTurned, turned.size.width], [true, 210]);
  const large = { ...crate, joined: [], top: { length: 380, width: 270 } };
  const single = { ...plan, cells: plan.cells.map((cell) => ({ ...cell, span: 1 })) };
  const cut = labelSheets(single, contentsOf(single, { rules: [] }, now, all).filled, [large], settingsOf({ faces: { case: { top: 'both' } } }));
  const halves = cut.flatMap(({ laid }) => laid.map(({ label }) => label));
  assert.deepEqual(halves.map(({ half, area }) => [half, area.width]), [[1, 190], [2, 190]]);
});

test('a plan has each cell at its place, and is not cut through cells that are one', () => {
  const [one, three, four] = [1, 3, 4].map((at) => ({ cell: { ...plan.cells[0], cell: at, span: at === 1 ? 2 : 1 }, parts: [] }));
  const whole = boxPlanOf(crate, [one, three, four])!;
  assert.deepEqual(whole.spots.map(({ row, column, span }) => [row, column, span]), [[1, 1, 2], [2, 1, 1], [2, 2, 1]]);
  assert.equal(halvesOf(whole), null);
  const single = halvesOf({ ...whole, spots: whole.spots.slice(1) });
  assert.deepEqual(single?.map(({ columns, spots }) => [columns, spots[0].column]), [[1, 1], [1, 1]]);
  assert.equal(boxPlanOf({ ...crate, layout: undefined }, [one, three]), null);
});

test('a new row, then a new sheet, once there is no room left', () => {
  const sizes = [[60, 50], [50, 20], [30, 40], [10, 20], [200, 5]].map(([width, height]) => ({ width, height }));
  assert.deepEqual(packed(sizes, (one) => one, { width: 100, height: 100 }).map(({ laid }) => laid.map(({ x, y }) => [x, y])),
    [[[0, 0], [0, 50], [50, 50], [80, 50]], [[0, 0]]]);
});

test('a ready choice keeps to the faces whose size is known', () => {
  assert.deepEqual(presetOf('everywhere', crate), { top: 'both', front: 'title', left: 'title', right: 'title', floor: 'both' });
  assert.deepEqual(presetOf('all', bag), { floor: 'both' });
  assert.deepEqual([presetOf('simple', crate), presetOf('none', crate)], [{ floor: 'both' }, {}]);
});
