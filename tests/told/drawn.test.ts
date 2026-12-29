import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fitted, tileHeight } from '../../src/model/print/fit.ts';
import { contentsOf } from '../../src/model/print/contents.ts';
import { labelSheets } from '../../src/model/print/labels.ts';
import { sayIn } from '../../src/i18n/words.ts';
import { type LabelSettings, settingsOf } from '../../src/model/print/settings.ts';
import { drawnLabel, faultsOf } from '../../src/told/drawn.ts';
import { codeOf } from '../../src/told/labels.ts';
import { all, bag, crate, now, plan } from '../model/print/print.kit.ts';

const drawnWith = (chosen: Partial<LabelSettings>) => {
  const settings = settingsOf(chosen);
  return drawnLabel(labelSheets(plan, contentsOf(plan, { rules: [] }, now, all).filled, [crate], settings)[0].laid[0].label, settings, sayIn('en'));
};

test('a label has its badge, its name and its parts, and each can be left out', () => {
  const whole = drawnWith({});
  assert.deepEqual([whole.code, whole.mark?.colour, whole.fit.title?.lines, whole.tiles.length], ['A1', 'blue', ['Small plates'], 3]);
  assert.deepEqual([drawnWith({ withBadge: false, withName: false }).fit.title?.lines, drawnWith({ withName: false }).fit.title?.lines], [['A1'], []]);
  const onlyParts = drawnWith({ faces: { case: { floor: 'pieces' } } });
  assert.deepEqual([onlyParts.fit.title, onlyParts.tiles.length], [null, 3]);
  const onlyName = drawnWith({ faces: { case: { floor: 'title' } } });
  assert.equal(onlyName.fit.grid, null);
  assert.ok(onlyName.fit.title!.font > whole.fit.title!.font, 'a name that is alone is larger');
});

test('the plan of a box has a title over its cells, that fill the rest', () => {
  const { spots, fit, tiles } = drawnWith({ faces: { case: { top: 'both' } } });
  assert.deepEqual([fit.title?.lines, tiles.length], [['Plates'], 0]);
  assert.deepEqual(spots.map(({ code, left, width, tiles: own }) => [code, left, width, own.length]), [['A1', 0, 110, 3], ['A3', 0, 55, 2]]);
  assert.ok(Math.abs(spots[1].top + spots[1].height - 90) < 1e-9);
});

test('a box that carries others says which, by their codes, under its parts or alone', () => {
  const crates = { ...crate, count: 2, unitCodes: { 1: '10', 2: '9' }, packedIn: { 1: { container: 'chest', unit: 1 }, 2: { container: 'chest', unit: 1 } } };
  const chest = { ...bag, id: 'chest', count: 1, unitsAside: [1], packedIn: undefined };
  const with9 = { ...bag, packedIn: undefined };
  const labelsWith = (containers: typeof bag[], chosen: Partial<LabelSettings> = {}) => {
    const settings = settingsOf(chosen);
    return labelSheets(plan, contentsOf(plan, { rules: [] }, now, all).filled, containers, settings)
      .flatMap(({ laid }) => laid.map(({ label }) => ({ label, drawn: drawnLabel(label, settings, sayIn('en')) })));
  };
  const alone = labelsWith([crates, with9, chest]).find(({ label }) => label.container.id === 'chest');
  assert.deepEqual([alone?.drawn.boxes?.words, alone?.drawn.boxes?.badges.map(({ code }) => code)], ['Holds the boxes', ['9', '10']]);
  assert.equal(labelsWith([crates, with9, chest], { withBoxes: false }).find(({ label }) => label.container.id === 'chest'), undefined);
  const inBag = { ...crates, packedIn: { 2: { container: 'bag', unit: 1 } } };
  const { drawn, label } = labelsWith([inBag, with9]).find((one) => one.label.container.id === 'bag')!;
  assert.deepEqual([drawn.boxes?.words, drawn.boxes?.badges[0].mark], ['Also holds the boxes', undefined]);
  const { fit, boxes } = drawn;
  const height = Math.ceil(drawn.tiles.length / fit.grid!.columns) * tileHeight(fit.grid!.tile, fit.grid!.withNumbers);
  assert.ok(height + fit.title!.height + 2 * fit.pad + boxes!.height <= label.area.height, 'nothing covers the parts');
});

test('a cell without a code of its own is told with that of its box', () => {
  assert.equal(codeOf({ ...crate, cellCodes: undefined }, 1, { unit: 1, cell: 3, span: 1 }), 'A.3');
});

test('the pictures are as large as they all hold; the numbers go first when they do not', () => {
  const area = { width: 60, height: 40 };
  const fit = (count: number) =>
    fitted(area, { name: 'Some plates', badge: 2, numbers: Array(count).fill('3024'), withNumbers: true, most: 12, mostAlone: 60 });
  for (const count of [1, 5, 20, 60]) {
    const { grid, title, pad } = fit(count);
    assert.ok(Math.ceil(count / grid!.columns) * tileHeight(grid!.tile, grid!.withNumbers) <= area.height - 2 * pad - title!.height, `${count}`);
  }
  const [few, many, tooMany] = [2, 120, 900].map((count) => fit(count).grid!);
  assert.ok(few.withNumbers && few.tile > 15);
  assert.deepEqual([many.withNumbers, many.isTooFull, tooMany.isTooFull], [false, false, true]);
  const label = { code: '', mark: undefined, tiles: [], fit: fit(900), spots: [] };
  assert.deepEqual(faultsOf(label, settingsOf({})), { isTooFull: true, lacksNumbers: true });
});
