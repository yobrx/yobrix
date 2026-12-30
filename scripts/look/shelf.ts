// What the pictures of parts start from: a project, its places, and how the label of a place looks.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { projectIn } from '../../src/computer/project-file.ts';
import type { Say } from '../../src/i18n/words.ts';
import { type Catalogue, openCatalogue } from '../../src/model/catalogue/catalogue.ts';
import { itemsOf } from '../../src/model/plan/items.ts';
import { placesOf } from '../../src/model/plan/places.ts';
import { makePlan } from '../../src/model/plan/plan.ts';
import { collectionOf } from '../../src/model/project/collection.ts';
import type { Project } from '../../src/model/project/project.ts';
import { placeLabel } from '../../src/told/labels.ts';
import { coloursOf } from '../../src/view/look/mark-colours.ts';
import { type Page, inChrome, wait } from './chrome.ts';

type Places = ReturnType<typeof placesOf>;
export type Place = NonNullable<ReturnType<Places['get']>>[number];
export interface Shelf { catalogue: Catalogue; project: Project; places: Places }

export async function openShelf(file: string, folder: string, say: Say): Promise<Shelf> {
  const catalogue = await openCatalogue(async (name) => new Uint8Array(readFileSync(path.join(folder, name))));
  const project = projectIn(file, say);
  const { parts } = await collectionOf(project, catalogue);
  return { catalogue, project, places: placesOf(makePlan(itemsOf(parts, project.grouping), project)) };
}

export function badgeOf(place: Place, { containers }: Project) {
  const container = containers.find(({ id }) => id === place.container)!;
  const mark = container.marks?.[place.unit];
  const { ground, ink, edge } = coloursOf(mark) ?? { ground: '#fff', ink: '#111', edge: '#555' };
  return { ...placeLabel(container, place, containers), container, symbol: mark?.symbol, ground, ink, edge };
}

export const safe = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

/** The picture of the first thing in a page, once all that is in it is there. */
export async function takePicture(html: string, width: number, file: string): Promise<void> {
  await inChrome(async (page: Page) => {
    await page.wear({ width, height: 300 });
    const height = await page.run(async (text) => {
      document.open();
      document.write(text);
      document.close();
      await Promise.all([...document.images].map((one) => one.decode().catch(() => undefined)));
      const { bottom } = document.body.firstElementChild!.getBoundingClientRect();
      return Math.ceil(bottom + Number.parseFloat(getComputedStyle(document.body).paddingBottom));
    }, html);
    await page.wear({ width, height });
    await wait(200);
    await page.picture(path.resolve(file));
  });
}
