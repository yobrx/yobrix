// The plan: which part goes in which cell. The same parts, containers and rules always give the same plan.
import { type Container, isUsed } from '../containers/containers.ts';
import { takenIn, unitKey } from '../containers/nesting.ts';
import { joinedInside, spanOf } from '../containers/partitions.ts';
import type { FamilySettings } from '../families/families.ts';
import { placeByFamily } from '../families/place.ts';
import { type FiguresRule, type PlaceRule, type Rule, isTarget, namedOnes, takeMatching } from '../rules/rules.ts';
import { boxForFigures, isAboutFigures } from './figures.ts';
import { type HeldCell, heldSpans, placeKey, putHeld } from './held.ts';
import { bySize, putUnsized } from './kin.ts';
import { renumber } from './numbering.ts';
import { smallestCells, takeSmallest } from './smallest.ts';
import { spread } from './spread.ts';
import { summed } from './summary.ts';
import type { Cell, FigureBox, Item, Plan, RuleOverflow, SmallCells } from './types.ts';

export interface PlanSettings {
  containers: Container[];
  /** How much of a cell may be filled, from 0.05 to 1: the parts leave holes between them, and a hand has to go in. */
  fill: number;
  /** The first one comes first. */
  rules: Rule[];
  /** Sorts by family, as a person would by hand, rather than by filling every cell to the same share. */
  families?: FamilySettings;
  /** What stays where it is: see `held.ts`. */
  held?: HeldCell[];
}

interface Known {
  /** The litres that the boxes packed in a unit take, by `unitKey`. */
  taken?: Map<string, number>;
  /** The cells kept as one, by `placeKey`. */
  spans?: Map<string, number>;
}

/** Every cell that may be used, empty. */
export function cellsOf(containers: Container[], fill: number, { taken, spans }: Known = {}): Cell[] {
  const cells: Cell[] = [];
  for (const container of containers)
    for (let unit = 1; unit <= container.count; unit++) {
      const litres = Math.max(0, container.litres - (taken?.get(unitKey({ container: container.id, unit })) ?? 0));
      for (let cell = 1, span = 1; cell <= container.cells; cell += span) {
        span = spans?.get(placeKey({ container: container.id, unit, cell })) ?? spanOf(container, unit, cell);
        if (!isUsed(container, unit, cell)) continue;
        const inside = joinedInside(container.inside, span);
        cells.push({ container: container.id, unit, cell, span, capacity: span * litres * fill, inside, used: 0, items: [] });
      }
    }
  return cells;
}

/** Where the plan is at, from one rule to the next. */
interface State {
  /** What is still to be sorted, and the cells left to do it. */
  items: Item[];
  free: Cell[];
  /** The cells that a rule keeps for itself. */
  reserved: Set<Cell>;
  /** What a rule wants only where it does not fit. */
  refused: Item[];
  overflows: RuleOverflow[];
  figures: FigureBox | null;
  small: SmallCells | null;
}

const without = (cells: Cell[], taken: Cell[]): Cell[] => cells.filter((cell) => !taken.includes(cell));
/** The reason is that of a try: the next one starts anew. */
const again = (items: Item[]): Item[] => items.map(({ reason: _, ...item }) => item);
const piecesIn = (items: Item[]): number => items.reduce((sum, { pieces }) => sum + pieces.reduce((n, { quantity }) => n + quantity, 0), 0);
const litresIn = (items: Item[]): number => items.reduce((sum, { litres }) => sum + litres, 0);

function placeFigures(state: State, rule: FiguresRule): void {
  const figures = state.items.filter(({ category }) => isAboutFigures(category));
  if (state.figures || !figures.length) return;
  const box = boxForFigures(state.free, figures, rule.container);
  if (!box.length) return;
  const left = spread(figures, box);
  state.figures = {
    container: box[0].container,
    unit: box[0].unit,
    needed: litresIn(figures),
    capacity: box.reduce((sum, { capacity }) => sum + capacity, 0),
    overflow: litresIn(left),
  };
  state.items = [...state.items.filter((item) => !figures.includes(item)), ...again(left)];
  if (rule.isShared) return;
  for (const cell of box) state.reserved.add(cell);
  state.free = without(state.free, box);
}

function placeSmallest(state: State): void {
  const cells = smallestCells(state.free);
  if (state.small || !cells.length) return;
  const { taken, rest } = takeSmallest(state.items, cells, state.free);
  const left = spread(taken, cells);
  state.small = {
    container: cells[0].container,
    cells: cells.length,
    pieces: piecesIn(cells.flatMap(({ items }) => items)),
    litres: cells.reduce((sum, { used }) => sum + used, 0),
  };
  state.items = [...rest, ...again(left)];
  state.free = without(state.free, cells);
}

function placeByRule(state: State, rule: PlaceRule): void {
  const { taken, rest } = takeMatching(state.items, rule.match);
  if (!taken.length) return;
  const target = state.free.filter((cell) => isTarget(rule.target, cell));
  const left = target.length ? spread(taken, target) : taken;
  state.items = rule.only ? rest : [...rest, ...again(left)];
  if (rule.only && left.length) {
    state.refused.push(...left.map((item): Item => ({ ...item, reason: 'rule' })));
    state.overflows.push({ rule: rule.id, pieces: piecesIn(left) });
  }
  if (!rule.reserve) return;
  for (const cell of target) state.reserved.add(cell);
  state.free = without(state.free, target);
}

function follow(state: State, rule: Rule): void {
  if (!rule.on) return;
  if (rule.kind === 'figures') placeFigures(state, rule);
  else if (rule.kind === 'small') placeSmallest(state);
  else placeByRule(state, rule);
}

/** What no rule took: first in the cells left, without cutting what the small cells could hold whole, then wherever there is room. */
function placeOthers({ items, free, reserved }: State, cells: Cell[]): Item[] {
  const left = spread(items, free, { universe: cells, keepWhole: true });
  return left.length ? spread(again(left), cells.filter((cell) => !reserved.has(cell)), { universe: cells }) : [];
}

export function makePlan(items: Item[], settings: PlanSettings): Plan {
  const fill = Math.min(Math.max(settings.fill, 0.05), 1);
  const containers = settings.containers.filter(({ aside }) => !aside);
  const taken = takenIn(settings.containers);
  const { families, held = [] } = settings;
  const cells = cellsOf(containers, fill, { taken, spans: heldSpans(held, containers) });
  const { sized, unsized } = bySize(held.length ? putHeld(items, cells, held) : items);
  const state: State = { items: sized, free: cells, reserved: new Set(), refused: [], overflows: [], figures: null, small: null };
  for (const rule of settings.rules) if (!families || rule.kind !== 'small') follow(state, rule);
  const others = families ? placeByFamily(state.items, { cells, free: state.free, containers, fill, settings: families })
    : placeOthers(state, cells);
  const unplaced = [...others, ...state.refused];
  const { overflows, figures, small } = state;
  if (!families) {
    const named = namedOnes(settings.rules);
    // A unit that carries boxes, or whose cells are not all alike, cannot be taken for another.
    const own = new Set([...taken.keys(), ...held.map(unitKey), ...cells.filter(({ span }) => span > 1).map(unitKey)]);
    renumber(cells.filter((cell) => !named.has(cell.container) && !own.has(unitKey(cell))), containers.map(({ id }) => id), figures);
  }
  putUnsized(cells, unsized, settings);
  return summed({ items, containers, fill, cells, unplaced, overflows, figures, small });
}
