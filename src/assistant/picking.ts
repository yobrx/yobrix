// The tool that says what to take, box after box, to build a set.
import { sayIn } from '../i18n/words.ts';
import { insteadsFrom } from '../model/picking/instead.ts';
import { modelOf } from '../model/picking/needs.ts';
import { homesOf } from '../model/plan/homes.ts';
import { codeAt, loadsOf } from '../told/loads.ts';
import { fields, text } from './fields.ts';
import { Impossible } from './scene.ts';
import { reads } from './tool.ts';

/** What an assistant reads is in English. */
const say = sayIn('en');

export const collectSet = reads<{ number: string }>({
  about: 'What to take to build a set again, box after box, each case and each box opened once: how many of each part and colour, `at` the code of its place. '
    + '`tooFew`: how many the loose parts lack in this colour. `instead`: what can take the place of a part that is not found, the nearest first, `each` of them for one. '
    + 'The page shows the same with pictures, to tick: menu Boxes, "Collect a set".',
  takes: fields({ number: text('The number of the set; it need not be in the project') }),
  run: async (scene, { number: said }) => {
    const { project: { containers, withUsual }, catalogue, collection } = scene;
    const model = await modelOf(said, catalogue);
    if (!model) throw new Impossible(`The catalogue does not know set ${said}`);
    const homes = homesOf(scene);
    const insteads = insteadsFrom(catalogue, collection.parts, model.needs, await catalogue.alike());
    const owned = new Map(collection.parts.map(({ number, colours }) => [number, colours]));
    const nameOf = (colour: number) => catalogue.colours.get(colour)?.name ?? String(colour);
    return {
      set: model.key, name: model.name, pieces: model.needs.reduce((sum, { quantity }) => sum + quantity, 0),
      boxes: loadsOf(model.needs, homes, containers, say).map(({ code, name, kind, lines }) => ({
        code, name, kind,
        parts: lines.map(({ need: { number, colour, quantity }, code: at, isSure }) => {
          const tooFew = withUsual ? 0 : quantity - (owned.get(number)?.get(colour) ?? 0);
          const instead = insteads({ number, colour, quantity }).flatMap(({ number: other, colour: tint, each, left }) => {
            const home = homes.placesOf(other)[0];
            return home ? [{ number: other, colour: nameOf(tint), each, left, at: codeAt(home, containers) }] : [];
          });
          return {
            number, name: catalogue.part(number)?.name ?? number, colour: nameOf(colour), quantity, at,
            ...(!isSure && { notInThePlan: true }), ...(tooFew > 0 && { tooFew }), ...(instead.length && { instead }),
          };
        }),
      })),
    };
  },
});
