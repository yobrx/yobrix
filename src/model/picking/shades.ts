// How near two colours are, as an eye sees them.
import type { Colour } from '../catalogue/types.ts';

/** One sees through it. */
export const isClear = ({ name }: Pick<Colour, 'name'>): boolean => /\btrans\b/i.test(name);

const shares = (hex: string): number[] => [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);

/** Lightness, then two axes of hue (CIE Lab): in red, green and blue, a dark purple would be near a dark grey. */
function seen(hex: string): number[] {
  const [r, g, b] = shares(hex).map((one) => (one > 0.04045 ? ((one + 0.055) / 1.055) ** 2.4 : one / 12.92));
  const [x, y, z] = [
    (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505, 0.2126 * r + 0.7152 * g + 0.0722 * b, (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089,
  ].map((one) => (one > 0.008856 ? Math.cbrt(one) : 7.787 * one + 16 / 116));
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

export function farFrom(one: Colour, other: Colour): number {
  const others = seen(other.hex);
  return Math.hypot(...seen(one.hex).map((value, i) => value - others[i]));
}

/**
 * What makes a grey drawing one of this colour: for red, green and blue, by how much its grey is multiplied, and what is added.
 * A dark colour keeps some of the light, or its edges would be lost.
 */
export const paintOf = ({ hex }: Pick<Colour, 'hex'>): { slope: number; add: number }[] => shares(hex).map((one) => {
  const dark = (1 - one) ** 2;
  return { slope: 1.25 * one + 0.3 * dark, add: 0.01 * one - 0.04 * dark };
});
