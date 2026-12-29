<img src="docs/images/icon.svg" width="96" height="96" alt="">

# YoBriX

**Where does each brick go?** Give YoBriX your sets and your boxes: it says which part goes in which cell, prints the labels, and always finds the same
answer. In the browser, with no server and no account; on its own, or inside your application, whole or in pieces.

[![Check](https://github.com/yobrx/yobrix/actions/workflows/check.yml/badge.svg)](https://github.com/yobrx/yobrix/actions/workflows/check.yml)

*[En français](README.fr.md)* · [What changed](CHANGELOG.md) · [Documentation](docs/README.md)

![Two cases, one of plates and tiles and one of bricks, each cell with its name, and under them the parts of one cell](docs/images/page.webp)

A flower is in one's hand: its name is enough to see its cell.

![“flower” is typed: two cells stay lit, and a press on one shows what it holds](docs/images/find-a-part.gif)

- **All your sets at once**: their parts are added up, with those of their figures, and without the sets that stay built.
- **It knows whether a part fits**: 38 785 parts have their size, and none is ever put where it does not go in. The others go with those like them, and are told.
- **A part is in one place**: with its printed versions, unless no cell can hold them all.
- **By family, if you like**: plates with plates, a cell for each common part, and the partitions to take out: see [sorting by family](docs/families.md).
- **Names that say what is inside**: "Slopes", "Bricks 1×2". Short, and never in place of those you wrote.
- **Your rules first**: this category in that box, the figures together, the smallest parts in the smallest cells.
- **What is missing is told**: how many boxes to buy, and which parts have no room.
- **Yours**: a project is a file that you keep. Nothing leaves your computer; it only goes for files when you say so.

It speaks English and French.

## A look at it

| | |
| --- | --- |
| ![A cell is taken with the mouse and let go on another: they change places, then “Undo” takes it back](docs/images/move-by-hand.gif) **You have the last word**: cells and parts are moved with the mouse, and what is put away stays where it is: see [the page](docs/page.md) | ![An assistant names a box and swaps two cells: the page shows it at once, and “Undo” takes it back](docs/images/with-an-assistant.gif) **With an assistant**: ask Claude in your own words, and see the boxes change: see [with an assistant](docs/assistants.md) |
| ![Labels ready to be cut, each with the name of a box and a picture of each of its parts](docs/images/labels.webp) **Labels**, with a drawing or the real picture of each part, for any side of a box: see [labels and lists](docs/labels.md) | ![The plan of a case, each cell at its place with its part](docs/images/lid.webp) **The plan of a box**, for its top or under its lid, with a colour and a symbol for those who do not read yet |

<p>
<img src="docs/images/phone-boxes.webp" width="220" alt="The boxes on a phone">
<img src="docs/images/phone-search.webp" width="220" alt="A part is looked for on a phone: two cells stay lit">
<img src="docs/images/phone-sets.webp" width="220" alt="The sets on a phone">
</p>

## Starting

[Node](https://nodejs.org) 24 or later is needed.

```bash
npm install
npm run yobrix -- catalogue
npm start
```

The page is then at `http://localhost:4730`; [examples/playroom.yobrix.json](examples/playroom.yobrix.json), the project of these pictures, is one to open there. The same in a terminal:

```bash
npm run yobrix -- plan examples/shelf.yobrix.json
npm run yobrix -- where examples/shelf.yobrix.json 3001
```

The first command downloads the lists of [Rebrickable](https://rebrickable.com/downloads/) and the parts library of [LDraw](https://www.ldraw.org), some
180 MB, and makes a catalogue of 24 MB of them. YoBriX does not bring these files: what one may do with them is for Rebrickable and LDraw to say.
[The catalogue](docs/catalogue.md) tells more.

## With Claude Code

Two skills come with YoBriX: `sort-bricks` finds a part, adds sets, names the boxes and prepares the labels; `embed-yobrix` puts a piece of it in a page.
[Claude Code](https://code.claude.com/docs) and Node 24 are needed; without Node, Claude offers to install it.

**In the Claude Desktop app**, without a terminal: open the **Code** tab on your computer, choose the folder where your project is, or is to be, and paste this:

```text
Install the YoBriX plugin from https://github.com/yobrx/yobrix for me, by running:
claude plugin install yobrix --marketplace yobrx/yobrix
If the command claude is not found, use the program whose path is in $CLAUDE_CODE_EXECPATH instead.
Then run node --version. If Node is missing, or older than 24, ask me whether to install it, and say how you would; do it only if I say yes.
At the end, tell me to open a new session to use YoBriX.
```

Claude may ask before it runs the command. The skills are there in the next session.

**In a terminal**, then start `claude` in that folder:

```bash
claude plugin install yobrix --marketplace yobrx/yobrix
```

Then ask in your own words:

- "Here are my sets, 10305 and 31165, and my boxes: where does everything go?"
- "Where does the 2 x 4 plate go?"
- "I bought six boxes of 2 litres: what would change?"

The first time, it asks before it downloads what [the catalogue](docs/catalogue.md) is made of, some 180 MB. To print, or to see the boxes, the page has to be
started from a copy of this repository: see [Starting](#starting).

```bash
claude plugin marketplace update yobrix && claude plugin update yobrix@yobrix
claude plugin uninstall yobrix@yobrix
```

The first line brings a newer version, the second takes it all out; in the app, ask Claude to run them. An assistant can also work on the page while you watch it, by MCP: see
[with an assistant](docs/assistants.md).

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

## Licence

[MPL 2.0](LICENSE). The sizes and the pictures come from the LDraw parts library, whose drawings are under CC BY 2.0 or 4.0; the sets, the parts and their real pictures from Rebrickable.

LEGO® is a trademark of the LEGO Group, which does not sponsor, authorise or endorse this project.
