import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decisionTree } from '../../../src/model/print/decision-tree.ts';
import type { Pictured } from '../../../src/model/print/in-pictures.ts';
import { type Studs, shapeOf, studsIn } from '../../../src/model/print/shapes.ts';

/** A box with these parts: their category, their name and how many are to sort. */
function box(id: string, ...parts: [category: string, name: string, now: number][]): Pictured {
  const container = { id, name: id, count: 1, cells: 1 } as Pictured['container'];
  const filled = { cell: { container: id, unit: 1, cell: 1, span: 1 }, parts: [] } as unknown as Pictured['filled'];
  const tiles = parts.map(([category, name, now]) => ({ number: name, name, category, quantity: now, now, pictures: [name] }));
  return { container, unit: 1, filled, tiles, carried: [] };
}
const size = (studs: Studs | null) => (studs ? `${studs.width}x${studs.length}` : '');
const told = (...places: Pictured[]) => decisionTree(places).map(({ kind, only, questions }) => [
  `${kind}${only ? ` > ${only.container.id}` : ''}`,
  ...questions.flatMap(({ shape, answers }) => answers.map(({ sizes, isTall, isShared, place }) => {
    const [from, to] = (sizes ?? [null, null]).map(size);
    return `${shape} ${from}${to === from ? '' : ` to ${to}`}${isTall ? ' tall' : ''}${isShared ? ' shared' : ''} > ${place.container.id}`;
  })),
]);

test('the sizes that follow each other and go to one box are one answer, from the smallest to the largest', () => {
  const small = box('small', ['Bricks', 'Brick 1 x 2', 50], ['Bricks', 'Brick 1 x 3', 9]);
  const long = box('long', ['Bricks', 'Brick 1 x 16', 1], ['Bricks', 'Brick 1 x 8', 4], ['Bricks', 'Brick 2 x 8', 3]);
  assert.deepEqual(told(small, long), [['bricks', 'brick 1x2 to 1x3 > small', 'brick 1x8 to 1x16 > long', 'brick 2x8 > long']]);
});

test('a size that goes to several boxes says so, and which one is for the high ones', () => {
  const [[, ...answers]] = told(box('low', ['Bricks', 'Brick 1 x 1', 9]), box('high', ['Bricks', 'Brick 1 x 1 x 5', 2]));
  assert.deepEqual(answers, ['brick 1x1 shared > low', 'brick 1x1 tall shared > high']);
});

test('what there is the most of is asked first, and the rest last', () => {
  const places = [
    box('a', ['Tools', 'Spanner', 99], ['Tiles', 'Tile 1 x 1', 5]),
    box('b', ['Plates Special', 'Plate Special 1 x 2 with Ladder', 20], ['Plates', 'Plate 1 x 2', 8], ['Tiles', 'Tile 1 x 6', 1]),
    box('c', ['Plates', 'Plate 4 x 4', 1], ['Minifig Heads', 'Head', 7]),
  ];
  assert.deepEqual(told(...places).map(([kind]) => kind), ['plates', 'figures > c', 'tiles', 'misc > a']);
  assert.deepEqual(told(...places)[0].slice(1), ['plate 1x2 > b', 'plate 4x4 > c', 'plateOther 1x2 > b']);
});

test('the largest part is always among the examples, with its size', () => {
  const many = ['1 x 2', '1 x 3', '1 x 4', '1 x 6', '1 x 8', '2 x 2'].map((one, i): [string, string, number] => ['Plates', `Plate ${one}`, 90 - i]);
  const [{ examples, sizes }] = decisionTree([box('a', ...many, ['Plates', 'Plate 16 x 16', 1]), box('b', ['Plates', 'Plate 3 x 3', 1])]);
  assert.equal(examples.length, 5);
  assert.deepEqual([examples[4].tile.name, size(examples[4].studs)], ['Plate 16 x 16', '16x16']);
  assert.deepEqual(sizes?.map(size), ['1x2', '16x16']);
});

test('a name tells the shape and the size, whichever side it says first', () => {
  const seen = (category: string, name: string) => {
    const { shape, kind } = shapeOf(category, name);
    return `${kind} ${shape} ${size(studsIn(shape, name))}`.trim();
  };
  assert.equal(seen('Bricks Sloped', 'Brick Sloped 45° 2 x 1 with 2/3 Cutout'), 'slopes slope 1x2');
  assert.equal(seen('Plates Special', 'Bracket 1 x 2 - 2 x 4 Inverted'), 'plates bracket 2x4');
  assert.equal(seen('Technic Axles', 'Technic Axle 16'), 'technic axle 0x16');
  assert.equal(seen('Technic Axles', 'Technic Axle 5.5 with Stop'), 'technic axle');
  assert.equal(seen('Bricks Round and Cones', 'Cone 1 1/2 x 1 1/2 x 2/3'), 'bricks brickRound');
  assert.equal(seen('Wheels and Tyres', 'Tyre 21 x 12'), 'vehicles tyre');
  assert.equal(seen('Bricks Special', 'Car Base 6 x 12'), 'vehicles vehicleOther');
  assert.equal(seen('Minifig Headwear', 'Hair'), 'figures figure');
  assert.equal(seen('Never seen', 'Thing 1 x 1'), 'misc other');
});
