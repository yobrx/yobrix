import assert from 'node:assert/strict';
import { test } from 'node:test';
import { basesOf } from '../../../src/model/catalogue/bases.ts';

const KNOWN = ['3024', '3626c', '973'];
const relations = [
  { type: 'M', child: 'a', parent: 'mould' }, { type: 'P', child: 'a', parent: 'print' }, { type: 'M', child: 'print', parent: 'first' },
  { type: 'A', child: 'b', parent: 'other' }, { type: 'P', child: 'x', parent: 'y' }, { type: 'P', child: 'y', parent: 'x' },
];
const base = basesOf(relations, (part) => KNOWN.includes(part));

test('a print comes before a mould, and one goes up to the first of them', () => assert.equal(base('a'), 'first'));
test('a part that can stand for another is not a variant of it', () => assert.equal(base('b'), 'b'));
test('two parts that name each other do not turn for ever', () => assert.equal(base('x'), 'y'));
test('without a relation, the end that says a print is taken off, when such a part exists', () => {
  assert.deepEqual(['3024pr0012', '3626cpb2a', '9999pr1', '973'].map(base), ['3024', '3626c', '9999pr1', '973']);
});
