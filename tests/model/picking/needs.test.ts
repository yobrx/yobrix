import assert from 'node:assert/strict';
import { test } from 'node:test';
import { modelIn, modelOf } from '../../../src/model/picking/needs.ts';
import { smallCatalogue } from '../catalogue/catalogue.kit.ts';

const catalogue = await smallCatalogue();

test('a set needs its parts and those of its figures, without the spare ones', async () => {
  const model = await modelOf('10', catalogue);
  assert.deepEqual([model?.key, model?.name], ['10-1', 'House']);
  assert.deepEqual(model?.needs.map(({ number, colour, quantity }) => [number, colour, quantity]).sort(), [['3001', 4, 3], ['3024', 0, 2], ['3626c', 4, 2]]);
  assert.equal(await modelOf('404', catalogue), null);
});

test('a list of Rebrickable is read, the same part taken once, and any other file is refused', () => {
  const { key, needs } = modelIn('Part,Color,Quantity\n3001,4,2\n"3001",4,1\n3001,0,1\nnew,0,5\n', 'Boat', catalogue);
  assert.equal(key, 'list Boat');
  assert.deepEqual(needs, [{ number: '3001', colour: 4, quantity: 3 }, { number: '3001', colour: 0, quantity: 1 }, { number: 'new', colour: 0, quantity: 5 }]);
  assert.throws(() => modelIn('name,size\na,2\n', 'Else', catalogue), /no column/);
  assert.throws(() => modelIn('Part,Color,Quantity\n3001,4,many\n', 'Else', catalogue), /no part/);
});
