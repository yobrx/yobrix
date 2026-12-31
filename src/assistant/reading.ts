// The tools that only look.
import { findParts } from '../model/parts/find.ts';
import { partsOfSets } from '../model/parts/parts.ts';
import { pieceOf } from '../model/plan/items.ts';
import { likelyCell } from '../model/plan/kin.ts';
import { cellsInOrder, placesOf } from '../model/plan/places.ts';
import type { Cell } from '../model/plan/types.ts';
import { colourBoxesOf } from '../model/colours/boxes.ts';
import { ALL_STARS, PIECES, challengeOf, starsWon } from '../model/colours/play.ts';
import type { Project } from '../model/project/project.ts';
import { boxCalled } from '../told/colours.ts';
import { fields, listOf, text, whole, yes } from './fields.ts';
import { Impossible, boxOf, cellSaid, partsSaid, rounded, summaryOf } from './scene.ts';
import { collectSet } from './picking.ts';
import { reads } from './tool.ts';

/** The most that is given at once: more is asked for by a narrower question. */
const MOST = 200;

/** What there is to say to a child: the box of each colour, and the next thing to do. */
function forKids(project: Project) {
  const next = challengeOf(project);
  return {
    boxOfEachColour: colourBoxesOf(project).filter(({ colours }) => colours.length)
      .map((box) => ({ at: `${box.container.id}#${box.unit}`, called: boxCalled(box), colours: box.colours })),
    stars: { won: starsWon(project), all: ALL_STARS, byColour: project.play?.stars ?? {}, cups: project.play?.cups ?? 0 },
    nextChallenge: next && { colour: next.colour, pieces: next.step === 'last' ? 'all that are left' : PIECES[next.step], boxes: next.boxes.map(boxCalled) },
  };
}

const readProject = reads({
  about: 'The project: for whom it is (`mode`), its sets, its boxes with their sizes in millimetres, its rules in their order, and how the plan goes. In the mode `kids`, '
    + '`kids` says the box of each colour, the stars and the next challenge: the plan by sort of part does not count then. Start with it.',
  takes: fields({}),
  run: (scene) => {
    const { project: { name, fill, grouping, families, sets, containers, rules, held, mode, withUsual }, catalogue } = scene;
    return {
      name, mode: mode ?? null, withUsualParts: withUsual ?? false, fillAtMost: fill, grouping, families: families ?? null,
      sets: sets.map((set) => ({ ...set, name: catalogue.set(set.number)?.name ?? null })),
      boxes: containers, rules, cellsPutAway: held?.filter(({ isDone }) => isDone).length ?? 0, planIsKept: held !== undefined,
      ...(mode === 'kids' && { kids: forKids(scene.project) }), plan: summaryOf(scene),
    };
  },
});

const readCells = reads<{ box?: string; unit?: number; withEmpty?: boolean }>({
  about: 'What is in each cell. Every part is named when a box is given; otherwise only the categories. `at` names a cell in the other tools.',
  takes: fields({
    'box?': text('The id of a box'), 'unit?': whole(1, 1000, 'Which one of these boxes'), 'withEmpty?': yes('The empty cells too'),
  }),
  run: (scene, { box, unit, withEmpty }) => {
    if (box) boxOf(scene.project, box);
    const done = new Set(scene.project.held?.filter(({ isDone }) => isDone).map((one) => `${one.container}#${one.unit}.${one.cell}`));
    const wanted = cellsInOrder(scene.plan)
      .filter((cell) => (!box || cell.container === box) && (!unit || cell.unit === unit) && (withEmpty || cell.items.length));
    const said = (cell: Cell) => {
      const named = cellSaid(scene, cell);
      return {
        ...named, share: rounded(cell.used / cell.capacity), ...(done.has(named.at) && { isPutAway: true }),
        ...(box ? { parts: partsSaid(cell) } : { categories: [...new Set(cell.items.map(({ category }) => category))] }),
      };
    };
    return { cells: wanted.slice(0, MOST).map(said), more: Math.max(0, wanted.length - MOST) };
  },
});

const findPartsTool = reads<{ words: string }>({
  about: 'Where a part goes, by its number or by the words of its English name, such as "plate 2x4". Without words, nothing is found.',
  takes: fields({ words: text('A number, or words of the name') }),
  run: (scene, { words }) => {
    const { collection, plan, catalogue } = scene;
    const places = placesOf(plan);
    const found = words.trim() ? findParts(collection.parts, words) : [];
    const known = found.length ? null : catalogue.part(words.trim());
    const likely = known && likelyCell(plan.cells, scene.project, known.category, pieceOf({ ...known, quantity: 1, colours: new Map() }));
    return {
      parts: found.slice(0, MOST).map(({ number, name, category, quantity }) =>
        ({ number, name, category, quantity, places: (places.get(number) ?? []).map((cell) => cellSaid(scene, cell)) })),
      more: Math.max(0, found.length - MOST),
      ...(known && { notInTheSets: {
        number: known.number, name: known.name, category: known.category, ...(likely && { goesWithThoseLikeIt: cellSaid(scene, likely) }),
      } }),
    };
  },
});

const findSets = reads<{ words: string }>({
  about: 'Sets of the catalogue, by the beginning of a number or by words of the English name.',
  takes: fields({ words: text('A number, or words of the name') }),
  run: ({ catalogue }, { words }) => ({ sets: catalogue.findSets(words, 20) }),
});

const readSets = reads<{ numbers: string[] }>({
  about: 'What one copy of each of these sets holds, and where its parts are in the plan of today. The sets need not be in the project.',
  takes: fields({ numbers: listOf(text('The number of a set'), 'The sets') }),
  run: async (scene, { numbers }) => {
    const places = placesOf(scene.plan);
    return {
      sets: await Promise.all(numbers.map(async (said) => {
        const set = scene.catalogue.set(said);
        if (!set) throw new Impossible(`The catalogue does not know set ${said}`);
        const { parts } = await partsOfSets([{ number: set.number, quantity: 1, isBuilt: false, withSpares: true }], scene.catalogue);
        return {
          ...set,
          parts: parts.map(({ number, name, quantity }) =>
            ({ number, name, quantity, places: (places.get(number) ?? []).map((cell) => cellSaid(scene, cell).at) })),
        };
      })),
    };
  },
});

export const READING = {
  read_project: readProject, read_cells: readCells, find_parts: findPartsTool, find_sets: findSets, read_sets: readSets,
  collect_set: collectSet,
};
