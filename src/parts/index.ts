// The parts that any page can show, and their tags. Built in one file, `dist/yobrix.js`, with nothing to add to it.
import { WHOLE } from '../controller/zones.ts';
import { Part, type PartOptions } from './part.tsx';
import { defineTags } from './tags.ts';

const PIECE = { menus: false, tools: null, boxes: false, panels: [], files: false } as const;

/** Everything: the menus, the boxes and the panels. */
export class Sorter extends Part {
  constructor(element: Element, options: PartOptions) {
    super(element, options, { ...WHOLE, panels: WHOLE.panels.filter((one) => one !== 'assistant'), files: false });
  }
}
/** The boxes and what is in the cell one looks at. */
export class Boxes extends Part {
  constructor(element: Element, options: PartOptions) { super(element, options, { ...PIECE, boxes: true, panels: ['cell'] }); }
}
/** Where does this part go? */
export class Finder extends Part {
  constructor(element: Element, options: PartOptions) { super(element, options, { ...PIECE, tools: 'search', panels: ['parts'] }); }
}
/** The sets one has. */
export class Sets extends Part {
  constructor(element: Element, options: PartOptions) { super(element, options, { ...PIECE, panels: ['sets'] }); }
}
/** What goes where. */
export class Rules extends Part {
  constructor(element: Element, options: PartOptions) { super(element, options, { ...PIECE, panels: ['rules'] }); }
}
/** What is on the labels, and the way to the printer. */
export class Labels extends Part {
  constructor(element: Element, options: PartOptions) { super(element, options, { ...PIECE, panels: ['labels'] }); }
}

export type { PartOptions };
export { openCatalogue } from '../model/catalogue/catalogue.ts';
export type { CellPlace } from '../model/plan/held.ts';
export type { Project } from '../model/project/project.ts';

defineTags({ sorter: Sorter, boxes: Boxes, finder: Finder, sets: Sets, rules: Rules, labels: Labels });
