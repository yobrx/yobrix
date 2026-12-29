// What tells a box from another at a glance, for whoever does not read yet: a colour, a symbol, a shade. The plan does not depend on it.
export const COLOURS = ['blue', 'red', 'orange', 'yellow', 'green', 'grey', 'black', 'purple', 'pink'] as const;
export const SYMBOLS = ['plate', 'brick', 'slope', 'gear', 'leaf', 'wheel', 'head', 'star', 'heart'] as const;
/** From 1, the lightest, to the darkest. */
export const SHADES = 8;

export interface Mark {
  colour?: typeof COLOURS[number];
  symbol?: typeof SYMBOLS[number];
  /** Tells apart the boxes of the same colour. */
  shade?: number;
  /** A pale ground with an edge of the colour, rather than a full one. */
  isPale?: boolean;
}
