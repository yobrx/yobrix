// What to take for a model: each case is opened once, and each part says its cell.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sayIn } from '../../src/i18n/words.ts';
import type { Container } from '../../src/model/containers/containers.ts';
import type { Cell } from '../../src/model/plan/types.ts';
import { loadsOf } from '../../src/told/loads.ts';
import { tintName } from '../../src/told/tint-name.ts';

const inside = { length: 100, width: 100, height: 50 };
const containers: Container[] = [
  { id: 'case', name: 'Case', count: 1, cells: 12, litres: 2, inside, unitCodes: { 1: 'A' }, cellCodes: { '1.1': 'A1', '1.2': 'A2' }, marks: { 1: { colour: 'blue' } } },
  { id: 'bag', name: 'Wheels', count: 1, cells: 1, litres: 3, inside: null, unitCodes: { 1: '23' } },
];
const at = (container: string, cell = 1): Cell => ({ container, unit: 1, cell, span: 1, inside, capacity: 2, used: 0, items: [] });
const places = new Map(Object.entries({ plate: [at('case', 2), at('bag')], tile: [at('case', 1)], wheel: [at('bag')] }));
const homes = {
  isKnown: (part: string) => places.has(part), placesOf: (part: string) => places.get(part) ?? [],
  homeOf: (part: string) => places.get(part)?.[0] ?? (part === 'tyre' ? at('bag') : null),
};

test('a case is one load, whichever cells are used; what has no place comes last', () => {
  const needs = ['wheel', 'lost', 'plate', 'tyre', 'tile'].map((number) => ({ number, colour: 0, quantity: 1 }));
  const loads = loadsOf(needs, homes, containers, sayIn('en'));
  assert.deepEqual(loads.map(({ code, isCase, mark, lines }) => [code, isCase, mark?.colour, lines.map(({ need, code: cell, isSure }) => `${need.number} ${cell} ${isSure}`)]), [
    ['A', true, 'blue', ['tile A1 true', 'plate A2 true']], ['23', false, undefined, ['wheel 23 true', 'tyre 23 false']], ['?', false, undefined, ['lost ? false']],
  ]);
  assert.deepEqual(loads[0].lines.map(({ others }) => others), [[], ['23']]);
});

test('a colour is said in the language of the person, and as the catalogue does when nobody wrote it', () => {
  const colours = new Map([[71, { id: 71, name: 'Light Bluish Gray', hex: 'A0A5A9' }], [9, { id: 9, name: 'Newest', hex: '000000' }]]);
  const names = (language: 'en' | 'fr') => [71, 9, 5].map((id) => tintName(id, { colours }, sayIn(language)));
  assert.deepEqual([names('en'), names('fr')], [['Light Bluish Gray', 'Newest', '5'], ['gris clair', 'Newest', '5']]);
});
