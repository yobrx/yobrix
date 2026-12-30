// The colours a child sorts by: few enough to be told apart at a glance, each one with all its shades.

export const PART_COLOURS = [
  'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'brown', 'beige', 'black', 'grey', 'white', 'clear',
] as const;
export type PartColour = typeof PART_COLOURS[number];
/** Something said of some of the colours. */
export type ByColour<T> = Partial<Record<PartColour, T>>;

/**
 * What each one takes of the room, in hundredths: measured on the parts of all the sets since 2005, a large set counting as one of a
 * thousand parts.
 */
export const SHARES: Record<PartColour, number> = {
  red: 6.5, orange: 2, yellow: 4.5, green: 5.7, blue: 7.3, purple: 2.4, brown: 6.3, beige: 5,
  black: 19.5, grey: 26, white: 11.4, clear: 3.4,
};

/** Which ones go together when there are fewer boxes than colours, the first ones first. */
export const JOINED: [PartColour, PartColour][] = [
  ['brown', 'beige'], ['white', 'clear'], ['yellow', 'orange'], ['red', 'purple'], ['blue', 'green'], ['red', 'yellow'], ['red', 'brown'],
  ['red', 'blue'], ['white', 'grey'], ['black', 'grey'], ['red', 'black'],
];

export const sumOfShares = (colours: PartColour[]): number => colours.reduce((sum, one) => sum + SHARES[one], 0);
