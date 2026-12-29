<img src="docs/images/icon.svg" width="96" height="96" alt="">

# YoBriX

**Where does each brick go?** Give YoBriX your sets and your boxes: it says which part goes in which cell, and always finds the same answer. On its
own, or inside your application, with no server and no account.

*[En français](README.fr.md)* · [What changed](CHANGELOG.md) · [Documentation](docs/README.md)

> **At its beginnings.** It sorts, prints, goes in other pages and works with an assistant. Boxes named after what is in them are what comes next.

- **All your sets at once**: their parts are added up, with those of their figures, and without the sets that stay built.
- **It knows whether a part fits**: 38 785 parts have their size, and none is ever put where it does not go in.
- **A part is in one place**: with its printed versions, unless no cell can hold them all.
- **By family, if you like**: plates with plates, a cell for each common part, and the partitions to take out: see [sorting by family](docs/families.md).
- **You have the last word**: move a cell or some parts with the mouse, undo, redo. What is put away stays where it is: see [the page](docs/page.md).
- **Your rules first**: this category in that box, the figures together, the smallest parts in the smallest cells.
- **Labels to print**: for the bottom, the top or any side of a box, with a picture of each part, the plan of the cells, and lists by part, by set and by place: see [labels and lists](docs/labels.md).
- **With an assistant**: ask Claude in your own words where a part goes or what a new set changes, and see the boxes change: see [with an assistant](docs/assistants.md).
- **In your own site**: the boxes, the search or the labels alone, by one file or a tag: see [in another page](docs/embedding.md).
- **What is missing is told**: how many boxes to buy, and which parts have no room.
- **Yours**: a project is a file that you keep. Nothing leaves your computer.

It speaks English and French.

## Starting

[Node](https://nodejs.org) 24 or later is needed.

```bash
npm install
npm run yobrix -- catalogue
npm start
```

The page is then at `http://localhost:4730`; [examples/shelf.yobrix.json](examples/shelf.yobrix.json) is a project to open there. The same in a terminal:

```bash
npm run yobrix -- plan examples/shelf.yobrix.json
npm run yobrix -- where examples/shelf.yobrix.json 3001
```

The first command downloads the lists of [Rebrickable](https://rebrickable.com/downloads/) and the parts library of [LDraw](https://www.ldraw.org), some
180 MB, and makes a catalogue of 24 MB of them. YoBriX does not bring these files: what one may do with them is for Rebrickable and LDraw to say.
[The catalogue](docs/catalogue.md) tells more.

## In your code

Once built, with `npm run build`:

```ts
import { itemsOf, makePlan, openCatalogue, partsOfSets, placesOf, readProject } from 'yobrix';

const catalogue = await openCatalogue(async (file) => new Uint8Array(await (await fetch(`/catalogue/${file}`)).arrayBuffer()));
const project = readProject(text);
const { parts } = await partsOfSets(project.sets, catalogue);
const plan = makePlan(itemsOf(parts, project.grouping), project);
placesOf(plan).get('3001'); // the cells of the 2 x 4 brick
```

It runs in a page as in Node, and takes no other package with it. To show something, `yobrix/parts` has [the pieces](docs/embedding.md).

## What comes next

Boxes named after what is in them.

## Licence

[MPL 2.0](LICENSE). The sizes and the pictures come from the LDraw parts library, whose drawings are under CC BY 2.0 or 4.0; the sets and the parts from Rebrickable.

LEGO® is a trademark of the LEGO Group, which does not sponsor, authorise or endorse this project.
