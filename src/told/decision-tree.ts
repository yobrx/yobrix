// The sizes of the decision tree in words: "1×8", "1×8 to 1×16", "2 to 7 long".
import type { Say } from '../i18n/words.ts';
import type { Answer, Example } from '../model/print/decision-tree.ts';
import { titleOf } from './labels.ts';
import { partName } from './part-name.ts';

/** One size. What has no width is only as long as it is. */
export const studsTold = ({ width, length }: NonNullable<Example['studs']>): string => (width ? `${width}×${length}` : String(length));

/** `as`: "1×1 to 16×16" in a list, "from 1×1 to 16×16" by itself. */
export function sizesTold(sizes: NonNullable<Answer['sizes']>, say: Say, as: 'range' | 'from' = 'range'): string {
  const [from, to] = sizes.map(studsTold);
  const told = from === to ? from : say(`tree.${as}`, { from, to });
  return sizes[1].width ? told : say('tree.long', { size: told });
}

/**
 * What to look at to give this answer: its size, then the name of its box when the size is not enough. A box without a name has that of
 * a part.
 */
export function answerTold({ sizes, isTall, isShared, place, examples }: Answer, say: Say): { size: string; name: string } {
  const size = sizes ? sizesTold(sizes, say) : '';
  if (size && !isShared) return { size, name: '' };
  const { name } = titleOf(place);
  // The name of its kind is that of the other boxes too.
  const isOwn = name !== '' && (name !== place.container.name || place.container.count === 1);
  return { size: isTall ? say('tree.tall', { size }) : size, name: isOwn ? name : partName(examples[0].tile.name, say) };
}
