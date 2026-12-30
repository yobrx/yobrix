// Where the labels go on a photo of parts: near what they point at, and over no other part.
export type Spot = [x: number, y: number];
export interface Frame { x: number; y: number; width: number; height: number }
export interface Pointed { text: string; at: Spot[]; label?: Spot }

const TURNS = 16;
const FAR = [2.4, 3.2, 4.2, 5.5, 7];
const middle = (spots: Spot[]): Spot => [0, 1].map((i) => spots.reduce((sum, spot) => sum + spot[i], 0) / spots.length) as Spot;
const between = ([ax, ay]: Spot, [bx, by]: Spot): number => Math.hypot(ax - bx, ay - by);

/** The room that a label takes, in heights of its letters. */
export const sizeOf = (text: string, letter: number): Spot => [letter * (0.66 * text.length + 0.9), letter * 1.5];

function isOver([ax, ay]: Spot, [aw, ah]: Spot, [bx, by]: Spot, [bw, bh]: Spot): boolean {
  return Math.abs(ax - bx) < (aw + bw) / 2 && Math.abs(ay - by) < (ah + bh) / 2;
}

/** How far a spot is from the line between two others. */
function fromLine(spot: Spot, from: Spot, to: Spot): number {
  const long = between(from, to) ** 2 || 1;
  const along = ((spot[0] - from[0]) * (to[0] - from[0]) + (spot[1] - from[1]) * (to[1] - from[1])) / long;
  const part = Math.max(0, Math.min(1, along));
  return between(spot, [from[0] + part * (to[0] - from[0]), from[1] + part * (to[1] - from[1])]);
}

/** The middle of each label. One that was given stays where it is; the others go round their parts until nothing is in the way. */
export function placeLabels(all: Pointed[], frame: Frame, letter: number): Spot[] {
  const set = new Map(all.flatMap((one, i) => (one.label ? [[i, one.label] as const] : [])));
  all.forEach((one, i) => {
    if (set.has(i)) return;
    const size = sizeOf(one.text, letter);
    const heart = middle(one.at);
    const others = all.flatMap(({ at }, other) => (other === i ? [] : at));
    const cost = (spot: Spot): number => {
      const isOut = [0, 1].some((side) => {
        const start = side ? frame.y : frame.x;
        return spot[side] - size[side] / 2 < start || spot[side] + size[side] / 2 > start + (side ? frame.height : frame.width);
      });
      const hidden = [...others, ...one.at].filter((at) => isOver(spot, size, at, [letter * 2, letter * 2])).length;
      const covered = [...set].filter(([other, at]) => isOver(spot, size, at, sizeOf(`${all[other].text} `, letter))).length;
      const crossed = others.filter((at) => one.at.some((own) => fromLine(at, spot, own) < letter * 0.7)).length;
      return (isOut ? 100 : 0) + covered * 50 + hidden * 20 + crossed * 5 + between(spot, heart) / letter;
    };
    const choices = FAR.flatMap((far) => Array.from({ length: TURNS }, (_, turn): Spot => {
      const angle = (turn / TURNS) * 2 * Math.PI;
      return [heart[0] + Math.cos(angle) * far * letter, heart[1] + Math.sin(angle) * far * letter];
    }));
    set.set(i, choices.reduce((best, spot) => (cost(spot) < cost(best) ? spot : best)));
  });
  return all.map((_, i) => set.get(i)!);
}
