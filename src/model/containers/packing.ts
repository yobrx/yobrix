// Whether boxes go in another together, laid flat. A yes is sure; a no says that none of the ways that were tried works.
import type { Size } from './containers.ts';

interface Space extends Size {
  /** How high its floor is. */
  floor: number;
}

interface Way {
  /** The boxes along the length first, and the wide space kept beside them rather than after. */
  isLengthwise: boolean;
  isWideBeside: boolean;
}

const areaOf = ({ length, width }: Size): number => length * width;
const ORDERS = [
  (a: Size, b: Size) => areaOf(b) - areaOf(a) || b.height - a.height,
  (a: Size, b: Size) => b.height - a.height || areaOf(b) - areaOf(a),
];
const WAYS: Way[] = [true, false].flatMap((isLengthwise) => [true, false].map((isWideBeside) => ({ isLengthwise, isWideBeside })));

/** The lowest space that takes the box, and how it is turned there. */
function spaceFor(spaces: Space[], box: Size, isLengthwise: boolean): { at: number; length: number; width: number } | undefined {
  const [short, long] = [box.length, box.width].sort((a, b) => a - b);
  const turns = isLengthwise ? [[long, short], [short, long]] : [[short, long], [long, short]];
  let found: { at: number; length: number; width: number } | undefined;
  spaces.forEach((space, at) => {
    if (found && space.floor >= spaces[found.at].floor) return;
    const turn = turns.find(([length, width]) => length <= space.length && width <= space.width && box.height <= space.height);
    if (turn) found = { at, length: turn[0], width: turn[1] };
  });
  return found;
}

function goIn(room: Size, boxes: Size[], { isLengthwise, isWideBeside }: Way): boolean {
  const spaces: Space[] = [{ ...room, floor: 0 }];
  return boxes.every((box) => {
    const found = spaceFor(spaces, box, isLengthwise);
    if (!found) return false;
    const { at, length, width } = found;
    const space = spaces[at];
    // What is left beside it, after it, and above it: a box on another never goes past it.
    spaces.splice(at, 1,
      { ...space, length: space.length - length, width: isWideBeside ? space.width : width },
      { ...space, length: isWideBeside ? length : space.length, width: space.width - width },
      { floor: space.floor + box.height, length, width, height: space.height - box.height });
    return true;
  });
}

/** Kind after kind, as by hand: rows of the same box across the room, each kind turned the way that takes the least of its length. */
function goInRows({ length, width, height }: Size, boxes: Size[]): boolean {
  const kinds = Map.groupBy(boxes, (box) => [box.length, box.width, box.height].join());
  const taken = [...kinds.values()].map((same) => {
    const [box] = same;
    const turns = [[box.length, box.width], [box.width, box.length]].map(([along, across]) =>
      Math.ceil(same.length / (Math.floor(width / across) * Math.floor(height / box.height))) * along);
    return Math.min(...turns);
  });
  return taken.reduce((sum, one) => sum + one, 0) <= length;
}

export const allGoIn = (room: Size, boxes: Size[]): boolean =>
  goInRows(room, boxes) || goInRows({ ...room, length: room.width, width: room.length }, boxes)
  || ORDERS.some((order) => WAYS.some((way) => goIn(room, boxes.toSorted(order), way)));
