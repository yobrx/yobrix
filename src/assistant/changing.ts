// The tools that change the project. None takes out a set, a box or a rule: that is for the person, in the page.
import { type Language, sayIn } from '../i18n/words.ts';
import type { Container, Size } from '../model/containers/containers.ts';
import { carriedIn, unitKey } from '../model/containers/nesting.ts';
import { COLOURS, type Mark, SYMBOLS } from '../model/containers/marks.ts';
import { PART_COLOURS, type PartColour } from '../model/colours/colours.ts';
import { STEPS, starsOf, withColourIn, withStar } from '../model/colours/play.ts';
import { USUAL_FAMILIES } from '../model/families/families.ts';
import type { OwnedSet } from '../model/parts/parts.ts';
import type { Grouping } from '../model/plan/items.ts';
import { changedContainer, changedSet, marked, packed, renamed, switchedRule, withContainer, withRuleFor, withSets } from '../model/project/changes.ts';
import { type Moved, madeAnew, movedParts, putAway, swapped } from '../model/project/moves.ts';
import { MODES, type Mode, type Project, inMode } from '../model/project/project.ts';
import type { RuleMatch } from '../model/rules/rules.ts';
import { namedAfterContent } from '../told/content-names.ts';
import { type Field, amount, fields, listOf, oneOf, text, whole, yes } from './fields.ts';
import { Impossible, type Scene, boxOf, cellIn, placeIn } from './scene.ts';
import { changes } from './tool.ts';

const LANGUAGE_NAMES: Language[] = ['en', 'fr'];
const BOX = text('The id of the box');
const CELL = text('A cell, as `at` in read_cells: crate#2.5');
const mm = (what: string): Field => amount(1, 5000, `${what} in millimetres`);
const INSIDE = fields({ length: mm('Length'), width: mm('Width'), height: mm('Height') }, 'The inside of one cell; without it, any size goes in, as in a bag');
const ABOUT_BOX = {
  'count?': whole(0, 1000, 'How many of these boxes there are'),
  'cells?': whole(1, 500, 'How many cells one has; 1 for a plain box'),
  'litres?': amount(0.001, 10_000, 'What one cell holds, filled to the brim'),
  'inside?': INSIDE,
  'removable?': yes('The partitions between the cells come out'),
};
const chooseMode = changes<{ mode: Mode }>({
  about: 'For whom the project is. It changes what the page shows, and no part moves. In an empty project, `parents` also sorts by family and counts the '
    + 'usual parts, so that boxes are enough to start, without any set.',
  takes: fields({ mode: oneOf(MODES, 'kids: a few large boxes sorted by colour, and a game. parents: simple words, few questions, boxes first. collector: everything can be set') }),
  change: ({ project }, { mode }) => inMode(project, mode),
});

const COLOUR = oneOf(PART_COLOURS, 'The colour, with all its shades');
const onlyForKids = ({ project }: Scene): void => {
  if (project.mode !== 'kids') throw new Impossible('Only a project in the mode kids is sorted by colour: see choose_mode');
};
const placeColour = changes<{ colour: PartColour; at: string }>({
  about: 'In the mode `kids`: the box where a colour goes. The others stay where they are. Ask first when it has stars: its pieces are in a box for real.',
  takes: fields({ colour: COLOUR, at: text('A box, as `at` in read_project: crate#2') }),
  change: (scene, { colour, at }) => {
    onlyForKids(scene);
    const { box, unit } = placeIn(scene.project, at);
    return withColourIn(scene.project, colour, { container: box.id, unit });
  },
});
const winStar = changes<{ colour: PartColour }>({
  about: 'In the mode `kids`: gives a star for a colour, once the child or the parent says that its challenge is done. Never before.',
  takes: fields({ colour: COLOUR }),
  change: (scene, { colour }) => {
    onlyForKids(scene);
    if (starsOf(scene.project, colour) >= STEPS.length) throw new Impossible(`All the stars of ${colour} are won`);
    if (!scene.project.containers.length) throw new Impossible('There is no box yet');
    return withStar(scene.project, colour);
  },
});

const LITRE = 1_000_000;
const litresOf = ({ length, width, height }: Size): number => length * width * height / LITRE;

const knownSet = ({ catalogue }: Scene, said: string): string => {
  const set = catalogue.set(said);
  if (!set) throw new Impossible(`The catalogue does not know set ${said}`);
  return set.number;
};

const addSets = changes<{ numbers: string[] }>({
  about: 'Adds sets by number. One that is already there gets a copy more.',
  takes: fields({ numbers: listOf(text('The number of a set'), 'The sets') }),
  change: (scene, { numbers }) => withSets(scene.project, numbers.map((said) => knownSet(scene, said))),
});

const changeSet = changes<{ number: string } & Partial<OwnedSet>>({
  about: 'Changes a set of the project. The parts of a set that stays built are not to put away.',
  takes: fields({
    number: text('The number of the set'), 'quantity?': whole(1, 1000, 'How many copies'), 'isBuilt?': yes('It stays built'),
    'withSpares?': yes('Its spare parts count too'),
  }),
  change: (scene, { number, ...change }) => {
    const own = scene.project.sets.find((set) => set.number === number || set.number === scene.catalogue.set(number)?.number);
    if (!own) throw new Impossible(`Set ${number} is not in the project`);
    return changedSet(scene.project, own.number, change);
  },
});

type BoxAsked = Partial<Pick<Container, 'name' | 'count' | 'cells' | 'litres' | 'removable'>> & { inside?: Size };

const addBox = changes<BoxAsked & { name: string }>({
  about: 'Adds a kind of box. Give `inside`, or `litres` for a bag.',
  takes: fields({ name: text('Its name'), ...ABOUT_BOX }),
  change: ({ project }, { name, count = 1, cells = 1, litres, inside, ...others }) => {
    if (!litres && !inside) throw new Impossible('Say how large it is: `inside`, or `litres`');
    return withContainer(project, { name, count, cells, litres: litres ?? litresOf(inside!), inside: inside ?? null, ...others });
  },
});

const changeBox = changes<BoxAsked & { box: string; isAside?: boolean }>({
  about: 'Changes a kind of box, all its boxes at once: how many there are, their size. A new `inside` changes the litres too, unless they are given. '
    + 'One box, or one cell, gets its name and its colour from name_places.',
  takes: fields({ box: BOX, 'name?': text('The name of the whole kind, such as Crate'), ...ABOUT_BOX, 'isAside?': yes('It is not used for now') }),
  change: ({ project }, { box, isAside, ...change }) => {
    boxOf(project, box);
    const litres = change.litres ?? (change.inside && litresOf(change.inside));
    return changedContainer(project, box, { ...change, ...(litres && { litres }), ...(isAside !== undefined && { aside: isAside }) });
  },
});

interface Named extends Pick<Mark, 'colour' | 'symbol'> {
  at: string;
  name?: string;
  code?: string;
}
function namedAt(project: Project, { at, name, code, colour, symbol }: Named): Project {
  const { box, unit, cell } = placeIn(project, at);
  const isCell = cell !== undefined && box.cells > 1;
  if (isCell && (colour || symbol)) throw new Impossible(`"${at}": a colour and a symbol are for a whole box, such as ${box.id}#${unit}`);
  let next = project;
  for (const [names, words] of [[isCell ? 'cellNames' : 'unitNames', name], [isCell ? 'cellCodes' : 'unitCodes', code]] as const)
    if (words !== undefined) next = renamed(next, box.id, { names, unit, cell: isCell ? cell : undefined, text: words });
  const mark = { ...(colour && { colour }), ...(symbol && { symbol }) };
  return colour || symbol ? marked(next, box.id, unit, mark) : next;
}

const namePlaces = changes<{ places: Named[] }>({
  about: 'Names boxes and cells one by one, and gives a box its colour and its symbol, for the page and the labels. Short and simple names: a tired parent and a child of six read them. An empty name takes it out. '
    + 'Do not replace a name that the person gave without asking.',
  takes: fields({
    places: listOf(fields({
      at: text('crate#2 for a box, crate#2.5 for one of its cells'), 'name?': text('What it holds, in a few words'),
      'code?': text('What is written large on it: A, or A3'), 'colour?': oneOf(COLOURS, 'Of a box'), 'symbol?': oneOf(SYMBOLS, 'Of a box'),
    }), 'What to name'),
  }),
  change: ({ project }, { places }) => places.reduce(namedAt, project),
});

function packedAt(project: Project, at: string, into: string): Project {
  const { box, unit } = placeIn(project, at);
  if (!into) return packed(project, { container: box.id, unit }, null);
  const host = placeIn(project, into);
  const place = { container: host.box.id, unit: host.unit };
  if (host.box.cells > 1) throw new Impossible(`"${into}" has cells: boxes go in a plain box`);
  const isItself = host.box.id === box.id && host.unit === unit;
  if (isItself || host.box.packedIn?.[host.unit] || carriedIn(project.containers).has(unitKey({ container: box.id, unit })))
    throw new Impossible(`"${at}" cannot go in "${into}": a box that is in another holds no other`);
  return packed(project, { container: box.id, unit }, place);
}

const packBoxes = changes<{ boxes: string[]; into: string }>({
  about: 'Says that boxes are carried in a larger one. They take their room from its parts, and its labels say which boxes are inside.',
  takes: fields({ boxes: listOf(text('A box: crate#2'), 'The boxes'), into: text('The box they go in, such as chest#1; empty to take them out') }),
  change: ({ project }, { boxes, into }) => boxes.reduce((now, at) => packedAt(now, at, into), project),
});

const nameAfterContent = changes<{ language: Language }>({
  about: 'Names all the boxes and the cells after what the plan puts in them, in short words. A name that the person wrote is never replaced; one given here '
    + 'before is brought up to date.',
  takes: fields({ language: oneOf(LANGUAGE_NAMES, 'That of the person: names are on their labels') }),
  change: ({ project, plan }, { language }) => namedAfterContent(project, plan, sayIn(language)),
});

const addRule = changes<RuleMatch & { box: string; units?: number[]; cells?: number[]; isOnlyThere?: boolean; isAloneThere?: boolean }>({
  about: 'Sends some parts to a box. It comes before the other rules. Say at least one of categories, parts, word or within.',
  takes: fields({
    'categories?': listOf(text('A category, as read_cells gives it'), 'Those of these categories'),
    'parts?': listOf(text('The number of a part; its printed versions follow'), 'These parts'),
    'word?': text('Those whose English name has this'), 'within?': { ...INSIDE, description: 'Those that hold in this' },
    box: BOX, 'units?': listOf(whole(1, 1000, 'A unit'), 'Which of these boxes'), 'cells?': listOf(whole(1, 500, 'A cell'), 'Which of their cells'),
    'isOnlyThere?': yes('Nowhere else, even without room'), 'isAloneThere?': yes('Nothing else goes there'),
  }),
  change: ({ project }, { box, units, cells, isOnlyThere = false, isAloneThere = false, ...match }) => {
    if (!Object.keys(match).length) throw new Impossible('Say which parts: categories, parts, word or within');
    boxOf(project, box);
    const next = withRuleFor(project, match, box);
    const [{ id }] = next.rules;
    const target = { container: box, ...(units && { units }), ...(cells && { cells }) };
    return {
      ...next,
      rules: next.rules.map((rule) => (rule.id === id && rule.kind === 'place'
        ? { ...rule, target, only: isOnlyThere, reserve: isAloneThere } : rule)),
    };
  },
});

const switchRule = changes<{ rule: string; isOn: boolean }>({
  about: 'Follows a rule, or not any more.',
  takes: fields({ rule: text('The id of the rule'), isOn: yes('Whether it is followed') }),
  change: ({ project }, { rule, isOn }) => {
    if (!project.rules.some(({ id }) => id === rule)) throw new Impossible(`There is no rule "${rule}"`);
    return switchedRule(project, rule, isOn);
  },
});

const changeSorting = changes<{
  fillAtMost?: number; grouping?: Grouping; byFamily?: boolean; commonFrom?: number; commonUpTo?: number; withUsualParts?: boolean;
}>({
  about: 'How everything is sorted. By family, plates go with plates and each common part has a cell of its own.',
  takes: fields({
    'fillAtMost?': amount(0.05, 1, 'How much of a cell may be filled'), 'grouping?': oneOf(['category', 'part'], 'Used when it is not by family'),
    'byFamily?': yes('Whether it is by family'), 'commonFrom?': whole(2, 10_000, 'By family: a part is common from so many'),
    'commonUpTo?': amount(0, 10_000, 'By family: and when one of them is no larger than so many cubic centimetres'),
    'withUsualParts?': yes('The person has parts from other sets than those listed: the usual ones are counted too, as many as the boxes have room for'),
  }),
  change: ({ project }, { fillAtMost, grouping, byFamily, commonFrom, commonUpTo, withUsualParts }) => {
    const { families, withUsual, ...others } = project;
    const said = { ...(commonFrom && { commonFrom }), ...(commonUpTo !== undefined && { commonUpTo }) };
    const now = byFamily ?? families !== undefined;
    if (!now && (commonFrom || commonUpTo)) throw new Impossible('It is not sorted by family: say `byFamily` too');
    return {
      ...others, ...((withUsualParts ?? withUsual) && { withUsual: true }),
      fill: fillAtMost ?? project.fill, grouping: grouping ?? project.grouping,
      ...(now && { families: { ...USUAL_FAMILIES, ...families, ...said } }),
    };
  },
});

const WHY = { size: 'A part is too large for that cell', room: 'There is no room left in that cell' };
function doneOr(moved: Moved): Project {
  if ('refused' in moved) throw new Impossible(WHY[moved.refused]);
  return moved.project;
}

const moveParts = changes<{ from: string; to: string; parts: string[] }>({
  about: 'Moves some parts from a cell to another. From then on the whole plan stays as it is, and only what is new looks for a place.',
  takes: fields({ from: CELL, to: CELL, parts: listOf(text('The number of a part'), 'What to move') }),
  change: (scene, { from, to, parts }) =>
    doneOr(movedParts(scene.project, scene.plan, { from: cellIn(scene, from), to: cellIn(scene, to), parts })),
});

const swapCells = changes<{ one: string; other: string }>({
  about: 'Two cells give each other all they hold, with their names. One of them may be empty.',
  takes: fields({ one: CELL, other: CELL }),
  change: (scene, { one, other }) => doneOr(swapped(scene.project, scene.plan, cellIn(scene, one), cellIn(scene, other))),
});

const markPutAway = changes<{ cells: string[]; isDone: boolean }>({
  about: 'Says that the parts of these cells are in them for good, in the real box. Only when the person says so.',
  takes: fields({ cells: listOf(CELL, 'The cells'), isDone: yes('False: they are not any more') }),
  change: (scene, { cells, isDone }) =>
    cells.reduce((project, at) => putAway(project, scene.plan, cellIn(scene, at), isDone), scene.project),
});

const planAnew = changes({
  about: 'Makes the plan anew: all that is not put away for good may change place. Ask the person first when some parts are already in boxes.',
  takes: fields({}),
  change: ({ project }) => madeAnew(project),
});

export const CHANGING = {
  choose_mode: chooseMode, place_colour: placeColour, win_star: winStar,
  add_sets: addSets, change_set: changeSet, add_box: addBox, change_box: changeBox, name_places: namePlaces, pack_boxes: packBoxes,
  name_after_content: nameAfterContent, add_rule: addRule,
  switch_rule: switchRule, change_sorting: changeSorting, move_parts: moveParts, swap_cells: swapCells,
  mark_put_away: markPutAway, plan_anew: planAnew,
};
