# The page

`npm start` builds it and serves it at `http://localhost:4730`, to this computer only, with the catalogue of `data/catalogue`. Once built, `dist/app` can
be put on any site: when there is no catalogue beside it, in `catalogue/`, the page asks for the files and keeps them in the browser.

At the top the menus and the tools, in the middle your boxes with their cells, at the bottom the panels.

![The page in the dark](images/dark.webp)

## For children, parents or collectors

A new project asks who you are sorting for, and the menu **View** changes it at any time. Nothing is lost: what is not in view is only hidden, and the plan of the parts does not move.

| Mode | What the page shows |
| --- | --- |
| **For children** | One thing to do, large, then the boxes with their colours: see [for children](kids.md) |
| **For parents** | The search first, then the boxes, the sets and the labels. **Parts** and **Rules** are hidden, and what is seldom changed is under **More settings** |
| **For collectors** | Everything. It is also what a project shows that says nothing of it |

For parents, boxes are enough to start: see [the usual parts](plan.md#the-usual-parts).

## What one does with the mouse

| Gesture | What it does |
| --- | --- |
| Click on a cell | Shows what is in it, below |
| Click on the name of a box | Shows its name, its colour, its symbol and its size |
| Take a cell to another one | The two exchange all that they hold, with their names |
| Take a line of the panel **Cell** to a cell | Only these parts go there |

Without a mouse, the lists **Move to…** and **Exchange with…** of the panel do the same. A part never goes where it does not fit: the page says so, and
nothing moves. When there is not room for all, the rest stays, and the page says how many.

## The plan that stays

As soon as you say that a cell is put away, or move something, the plan stays as it is: a new set only looks for a place for its own parts.
**Make the plan anew** starts again with all the rest; what is put away stays, and what you moved is remembered as a rule.

## Names after what is inside

**Name the boxes after what is in them**, in the menu **Boxes** and in the panel **Summary**, gives a short name to each box and each cell: "Slopes",
"Bricks 1×2", "Tile 1×4". A name you wrote is never replaced. One given this way is brought up to date when you ask again, until you change it. The codes stay as
they are, no part moves, and **Undo** takes the names back.

## The panels

| Panel | What it is for |
| --- | --- |
| **Summary** | How many parts, what is missing, how far you are |
| **Cell** | What a cell holds, its name, and whether it is put away |
| **Box** | One box, then the size and the number of all those of its kind |
| **Sets** | Added by number, several at once, or by name; those that stay built are not sorted |
| **Parts** | Each part and its places; to look for one, see [where does this part go?](#where-does-this-part-go) |
| **Rules** | Sorting by family, how full a cell may be, and what goes where |
| **Labels** | What is printed, and on which faces of the boxes: see [labels and lists](labels.md) |
| **Assistant** | How Claude, or another one, works on the same project: see [with an assistant](assistants.md) |

## Where does this part go?

Type a number or a name at the top. What is found takes the whole page: the picture of each part, the box where it goes, large, with its sort ("Box 2 L", "Bag 3 L") and the one it is carried in, and how
many you have. The place that holds the most pieces of what is found comes first. Press a place to see all that is in it. On a phone, the menus leave until you close the search.

The pictures are the photos you got from Rebrickable, when `yobrix page` serves the page and they are on this computer, and the drawings of LDraw otherwise.

The names of the catalogue are in English, and not always those one expects: a remote is a "Control Unit". The search knows the usual words too, "controller", "tire",
"wrench", and in French "manette", "roue" or "plaque 2x4", in the singular or not, without minding the accents. They are in `src/lang/search`, one line each.

## A table to put away

Parts lie all over a table: **Put a table away**, at the top and in the menu **Boxes**, says which ones to take for each box. The photo goes dark, the parts of one
box stay lit and circled, and **Put away, next** goes to the next box: the cases first, then what is carried in a large box, then the others.
What is put away disappears from the photo, and the table shows under it: it is drawn from the table around each part, on your computer.

![The parts of one box are lit, then those of the next one](images/tidy-a-table.gif)

1. Take a photo of the table, from above, and open it with **Open a photo or a table**.
2. Press a part on the photo, then say which one it is, by its name or its number. Its box is told before you choose.
3. **Put them away** starts with the first box.

**Nothing is left behind**: while some parts of a box were not on the screen yet, the button says how many and shows them first. Under each part is its number in the
catalogue. Not sure of one? **Set aside** keeps it on the table; what waits comes back under the buttons, and at the end, with the box it goes to.
The top says how many parts are still to put away.

**What is not known leaves the table first**: the parts that nobody named, and those that have no box, are shown before all the others. Put them in a heap of their own, and press **Set aside, next**. The end
says how many they are: laid apart from each other, in a photo from near, on both sides, they are easier to know.

To make the photo easier to read, for you and for Claude, lay the parts on [the sorting mat](labels.md#the-sorting-mat).

Claude can do the second step: give it the photo, with the skill `label-photo`, and open the file it prepares. The page does not know the parts by itself. **Correct the
parts** shows every circle: press one to say that it is another part, to make it larger, or to take it out.

A part that no set of yours has goes with those like it, with a "?" beside it. If you move a family to another box, the table follows. The browser keeps the photo and
how far you are, and nothing leaves your computer; it is not in the file of the project. Drawn again, the photo no longer says where it was taken.

## A set to collect

To build a set again, its parts are in ten boxes. **Collect a set**, at the top, in the menu **Boxes** and on each line of the panel **Sets**, says what to take, one box a
screen: the cases first, each opened once, then what is carried in a large box, then the others.

<img src="images/phone-collect.webp" width="260" alt="A box on a phone: its label in large, then the parts to take in it, one is ticked, and another is replaced">

- **Press a part once you have it.** Its picture is in its colour: the photo when it is on this computer, else the drawing, painted.
- **Not found?** The page proposes what can take its place among your loose parts, once the set has its own: the same shape in another version, small parts instead of a
  large one, the same part in the nearest colours. Choose one, or go on: the end says what is still missing.
- **Instructions** opens the official ones, on the site of the maker. Not every old set has them there.
- **Another model**: export its parts from Rebrickable, as "Rebrickable CSV", and open the list. YoBriX does not have the instructions of these models.

The places are those of the plan: a part that is not put away yet is still where you left it. A replacement may hold less well, and two parts may be offered the same one.
The browser keeps what is ticked, set by set, and the printer gives all the boxes at once.

## Keys

| Keys | What they do |
| --- | --- |
| `Ctrl+Z`, `Ctrl+Shift+Z` | Undo, redo |
| `Ctrl+S`, `Ctrl+Shift+S` | Save, save under another name |
| `Ctrl+O` | Open a project |
| `Ctrl+P` | See the labels, then print them; `Esc` comes back |
| `/` | Look for a part |
| `→`, `←` | While a table is put away or a set collected: the next box, or back; `Esc` comes back to the boxes |

On a Mac, it is `⌘` in place of `Ctrl`.

## Where your work is

In a file, when you save; at each change, when the page was started with one, by `yobrix page my-bricks.yobrix.json`. Meanwhile, the browser keeps what you do at each change, so that closing the page loses nothing. A browser may forget it: the
file is what counts. Safari and Firefox cannot write the same file again, and download another each time.
