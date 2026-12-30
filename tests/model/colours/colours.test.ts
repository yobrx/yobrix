import assert from 'node:assert/strict';
import { test } from 'node:test';
import { colourBoxesOf } from '../../../src/model/colours/boxes.ts';
import { PART_COLOURS, SHARES } from '../../../src/model/colours/colours.ts';
import { ALL_STARS, challengeOf, playedAgain, starsWon, withColourIn, withStar } from '../../../src/model/colours/play.ts';
import { inMode, newProject, readProject, writeProject } from '../../../src/model/project/project.ts';
import { box } from '../plan/plan.kit.ts';

const project = (...containers: ReturnType<typeof box>[]) => ({ ...inMode(newProject('Ours'), 'kids'), containers });
const coloursIn = (one: Parameters<typeof colourBoxesOf>[0]) => colourBoxesOf(one).map(({ colours }) => colours.join(' '));

test('every colour has a box, however many boxes there are, and no box in use is left empty', () => {
  assert.equal(Math.round(Object.values(SHARES).reduce((sum, one) => sum + one)), 100);
  for (let count = 1; count <= 20; count++) {
    const all = colourBoxesOf(project(box('crate', count, 5)));
    assert.deepEqual(PART_COLOURS.filter((one) => !all.some(({ colours }) => colours.includes(one))), [], `${count}`);
    assert.ok(all.every(({ colours }) => colours.length), `${count}`);
  }
  assert.deepEqual(colourBoxesOf(project()), []);
});

test('colours that look alike go together first, and the largest box gets the most frequent', () => {
  assert.deepEqual(coloursIn(project(box('crate', 11, 5))).filter((one) => one.includes(' ')), ['brown beige']);
  assert.equal(coloursIn(project(box('small', 11, 2), box('large', 1, 20)))[11], 'grey');
  assert.equal(coloursIn(project(box('crate', 13, 5))).filter((one) => one === 'grey').length, 2);
});

test('a box put aside gets nothing, and a case counts as one box', () => {
  assert.deepEqual(coloursIn(project({ ...box('crate', 2, 5), unitsAside: [1] })), ['', PART_COLOURS.join(' ')]);
  assert.equal(colourBoxesOf(project(box('case', 2, 0.2, 22))).length, 2);
});

test('a colour goes where one says, and no other moves', () => {
  const before = project(box('crate', 6, 5));
  const from = coloursIn(before).findIndex((one) => one.includes('red'));
  const to = coloursIn(before).indexOf('black');
  const after = coloursIn(withColourIn(before, 'red', { container: 'crate', unit: to + 1 }));
  assert.equal(after[to], 'red black');
  assert.deepEqual(after.toSpliced(to, 1), coloursIn(before).map((one, i) => (i === from ? one.replace('red ', '') : one)).toSpliced(to, 1));
});

test('a colour whose box is gone finds another', () => {
  const gone = { container: 'gone', unit: 1 };
  assert.deepEqual(coloursIn({ ...project(box('crate', 1, 5)), colourBoxes: { red: gone } }), [PART_COLOURS.join(' ')]);
  const crowded = Object.fromEntries(PART_COLOURS.slice(1).map((one) => [one, { container: 'crate', unit: 1 }]));
  assert.deepEqual(coloursIn({ ...project(box('crate', 1, 5)), colourBoxes: crowded }), [PART_COLOURS.join(' ')]);
});

test('a star moves no colour, whatever the boxes', () => {
  for (const boxes of [[box('crate', 5, 5)], [box('small', 3, 1), box('large', 2, 9)], [box('crate', 15, 5)], [box('small', 9, 1), box('large', 6, 9)]]) {
    let now = project(...boxes);
    const before = coloursIn(now);
    for (const colour of PART_COLOURS) {
      now = withStar(now, colour);
      assert.deepEqual(coloursIn(now), before, colour);
    }
  }
});

test('what is in a box for real stays there when a box comes', () => {
  const starred = withStar(project(box('crate', 3, 5)), 'black');
  const [before] = colourBoxesOf(starred).filter(({ colours }) => colours.includes('black'));
  const more = colourBoxesOf({ ...starred, containers: [...starred.containers, box('large', 2, 30)] });
  assert.deepEqual(more.filter(({ colours }) => colours.includes('black')).map(({ container, unit }) => [container.id, unit])[0], ['crate', before.unit]);
});

test('the game goes from colour to colour, then ends with a cup and starts again', () => {
  let now = project(box('crate', 3, 5));
  assert.equal(challengeOf(project()), null);
  assert.deepEqual([challengeOf(now)?.colour, challengeOf(now)?.step, challengeOf(now, 1)?.colour, challengeOf(now, 12)?.colour], ['red', 'few', 'orange', 'red']);
  const seen: string[] = [];
  for (let next = challengeOf(now); next; next = challengeOf(now)) {
    seen.push(`${next.step} ${next.colour}`);
    now = withStar(now, next.colour);
  }
  assert.equal(new Set(seen).size, ALL_STARS);
  assert.deepEqual([seen[11], seen[12], seen[35]], ['few clear', 'more red', 'last clear']);
  assert.equal(withStar(now, 'red'), now);
  const again = playedAgain(now);
  assert.deepEqual([starsWon(again), again.play?.cups, challengeOf(again)?.colour], [0, 1, 'red']);
  assert.equal(playedAgain(withStar(again, 'red')).play?.cups, 1);
});

test('the file keeps the colours and the stars, and says what is wrong in them', () => {
  const played = withStar(project(box('crate', 3, 5)), 'red');
  const { play, colourBoxes } = readProject(writeProject(played));
  assert.deepEqual([play, colourBoxes], [played.play, played.colourBoxes]);
  const wrong = (change: object) => () => readProject(JSON.stringify({ ...JSON.parse(writeProject(played)), ...change }));
  assert.throws(wrong({ colourBoxes: { teal: { container: 'crate', unit: 1 } } }), /colourBoxes\.teal/);
  assert.throws(wrong({ play: { stars: { red: 9 } } }), /play\.stars\.red/);
});

test('children first or later, the plan of the parts and all the rest are left as they were', () => {
  const before = { ...newProject('Ours'), containers: [box('crate', 3, 5)] };
  assert.deepEqual(inMode(before, 'kids'), { ...before, mode: 'kids' });
});
