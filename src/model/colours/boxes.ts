// Which colours go in which box. No part is counted: a large box gets a colour of which there is usually a lot.
import { type Container, type UnitPlace, isUsed } from '../containers/containers.ts';
import { type ByColour, JOINED, PART_COLOURS, type PartColour, SHARES, sumOfShares } from './colours.ts';

export interface ColourBox {
  container: Container;
  unit: number;
  /** In the order of the colours. Empty for a box that is put aside. */
  colours: PartColour[];
}
export interface Coloured {
  containers: Container[];
  /** The colours that stay in the box they are said to be in. */
  colourBoxes?: ByColour<UnitPlace>;
}

/** In litres. A case is one box here: its cells are too small to sort by colour. */
export const roomOf = ({ container, unit }: Pick<ColourBox, 'container' | 'unit'>): number =>
  container.litres * Array.from({ length: container.cells }, (_, i) => i + 1).filter((cell) => isUsed(container, unit, cell)).length;

/** The colours in as many groups as there are boxes, or fewer. */
function groupsOf(colours: PartColour[], most: number): PartColour[][] {
  let groups = colours.map((one) => [one]);
  const join = (one: PartColour[], other: PartColour[]) => {
    groups = [...groups.filter((group) => group !== one && group !== other), [...one, ...other]];
  };
  for (const [first, second] of JOINED) {
    if (groups.length <= most) break;
    const [one, other] = [first, second].map((colour) => groups.find((group) => group.includes(colour)));
    if (one && other && one !== other) join(one, other);
  }
  // Those that a pair would have brought together may be elsewhere already.
  while (groups.length > most && groups.length > 1) {
    const [one, other] = groups.toSorted((a, b) => sumOfShares(a) - sumOfShares(b));
    join(one, other);
  }
  return groups.sort((a, b) => sumOfShares(b) - sumOfShares(a));
}

/** Every box there is, in the order of the project. The same boxes always get the same colours. */
export function colourBoxesOf({ containers, colourBoxes = {} }: Coloured): ColourBox[] {
  const all = containers.flatMap((container) => Array.from({ length: container.count }, (_, i) => ({
    container, unit: i + 1, colours: [] as PartColour[], room: roomOf({ container, unit: i + 1 }),
  })));
  const used = all.filter(({ room }) => room > 0).sort((a, b) => b.room - a.room);
  const boxOf = (colour: PartColour) => {
    const said = colourBoxes[colour];
    return said && used.find(({ container, unit }) => container.id === said.container && unit === said.unit);
  };
  for (const colour of PART_COLOURS) boxOf(colour)?.colours.push(colour);
  const free = used.filter(({ colours }) => !colours.length);
  const left = PART_COLOURS.filter((colour) => !boxOf(colour));
  if (free.length) for (const [i, group] of groupsOf(left, free.length).entries()) free[i].colours.push(...group);
  else for (const colour of left) leastFull(used, SHARES[colour])?.colours.push(colour);
  // A box more than there are colours helps the colour that has the least room.
  for (const box of used.filter(({ colours }) => !colours.length)) {
    const load = (colours: PartColour[]) => sumOfShares(colours)
      / used.filter((one) => one.colours.includes(colours[0])).reduce((sum, { room }) => sum + room, 0);
    const [fullest] = used.filter(({ colours }) => colours.length).sort((a, b) => load(b.colours) - load(a.colours));
    box.colours.push(...fullest.colours);
  }
  return all.map(({ container, unit, colours }) => ({ container, unit, colours: PART_COLOURS.filter((one) => colours.includes(one)) }));
}

const leastFull = <T extends { colours: PartColour[]; room: number }>(boxes: T[], more: number): T | undefined =>
  boxes.toSorted((a, b) => (sumOfShares(a.colours) + more) / a.room - (sumOfShares(b.colours) + more) / b.room)[0];
