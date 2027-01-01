# What changed

Each version, the last one first, in the words of those who use it. *[En français](CHANGELOG.fr.md)*

## 0.19.0, 2027-01-01

- **What is not known leaves the table first**: on a table to put away, the parts that nobody could name come before all the boxes. They go in a heap of their own, and the end says to take them in a photo from near.
- **Fewer wrong names on a photo**: Claude now reads each part a second time, large, on the photo as it is, beside the drawing of the part it named. A handle is no longer taken for the part next to it as easily. The script is `read-again.ts`.
- **For the pages that show a piece of YoBriX**: the file `yobrix.js` now weighs 158 KB packed, 1 more than before.

## 0.18.0, 2026-12-31

- **A set collected box after box**: to build a set again, **Collect a set** says what to take in each box, each case opened once. Press a part once you have it; the page remembers how far you are, set by set. It works on a phone, and prints.
- **Each part in its own colour**: its photo when it is on this computer, else its drawing, painted in the right colour. Before, a picture could be of another one.
- **A part is not found?** The page proposes what can take its place: another version, several small ones, or the same in a near colour, among the parts that the set leaves. The end says what is still missing.
- **The instructions**: a button opens the official ones of the set.
- **Other models too**: open the list of parts that Rebrickable exports.
- **Claude knows it as well**: ask it what to take to build a set; the tool is `collect_set`.
- **More replacements with a new catalogue**: `yobrix catalogue` now also keeps which parts can stand for one another. The one you have still works.
- **For the pages that show a piece of YoBriX**: the file `yobrix.js` now weighs 157 KB packed, 2 more than before.

## 0.17.0, 2026-12-31

- **A table put away box after box**: on a photo of the parts, only those of one box stay lit, and a button goes to the next box, case after case. Say which part is which by pressing it, or open the table that Claude prepared; what is wrong is corrected there. What is put away disappears from the photo. It works on a phone, and remembers how far you are.
- **Nothing is forgotten on the table**: the button to the next box first shows the parts that one has not seen yet. A part that one is not sure of can be set aside: it comes back at the end, with its box. The number of each part is under it, and the top says how many are left.
- **A sorting mat to print**: twelve sheets of A4 to tape together, with squares of a stud and zones that have a name. Parts laid on it are easier to tell on a photo. Ask Claude for it: the skill `sorting-mat` makes it.
- **Where all this goes, on the photo itself**: the skill `label-photo` draws a line from each part to the label of its box, and can make a page to send to a phone.
- **A few parts in one picture**: a script draws each one with its size and its box.
- **For the pages that show a piece of YoBriX**: the file `yobrix.js` now weighs 155 KB packed, 8 more than before.

## 0.16.0, 2026-12-30

- **For children**: a third mode, that sorts by colour in a few large boxes. Say what boxes you have: each of twelve colours gets its own, or shares one with a colour that looks like it.
- **A game**: one thing to do at a time, "Put away 5 red pieces", with the colour and the box in large; then a star, and the next one. Three stars for each colour, and a cup when everything is put away. Nothing is timed. What has a star keeps its box, even when you add others.
- **Without reading**: colours, large codes, and a voice when one wants it, that of the computer itself: nothing is sent anywhere.
- **The settings stay with the parents**: they are behind a small multiplication.
- **A label with its colours for each box**, to print and to stick on.
- **Claude plays too**: it says the next challenge, to the child or to the parent, and `win_star` gives the star; `place_colour` changes the box of a colour.
- **For the pages that show a piece of YoBriX**: the file `yobrix.js` now weighs 146 KB packed, 6 more than before.

## 0.15.0, 2026-12-30

- **For parents, or for a collector**: a new project asks who you are sorting for. For parents, the page shows the search first, then the boxes, the sets and the labels; the rules and the fine settings are out of the way. The menu **View** changes it at any time: no part moves, and nothing is lost. A project you already have shows all it did.
- **Boxes are enough to start**: without any set, YoBriX fills your boxes with the parts that sets usually hold, in their usual proportions. The places count; the quantities are a guess, and it says so. The sets you add make the plan truer, and **I also have other parts than those of these sets** says whether the usual ones still count.
- **A part that nobody listed has a place too**: when the usual parts count, the search looks through the whole catalogue, and says with which ones to put it.
- **Claude knows who it is for**: it reads the mode, asks for it when there is none, and speaks accordingly; `choose_mode` changes it.

## 0.14.0, 2026-12-30

- **The search shows pictures, on the whole page**: each part found with its picture, the box where it goes in large, what sort of box it is ("Box 2 L", "Bag 3 L"), and the larger box it is carried in. Before, one had to open a panel and read a table that took half of a phone. The most likely place comes first, and pressing it opens the box.

## 0.13.1, 2026-12-30

- **The search understands everyday words**: "remote", "tire" or "wrench" are found, though the catalogue calls them otherwise. In French, where nothing was found but the English names, "manette", "roues" or "plaque 2x4" now are.

## 0.13.0, 2026-12-29

- **Tabs on the decision tree**: at the right edge of each sheet, the families it is about, in the colour of their boxes. Each family has the same place on every sheet, and the first one shows them all: one finds the right sheet without opening the pile. A family that goes on says so in its title.

## 0.12.0, 2026-12-29

- **A decision tree** (**Decision tree: where does this part go?**, in the panel **Labels**): with a part in the hand, one answers short questions, "Is it flat, with studs on top?", then its size, "1×8 to 1×16", until its box. It is made from your plan, and follows it when it changes. What you have the most of to sort is asked first, and the largest part is always shown, with its size.
- **One small label for each box**, all on one sheet or two: its code, its colour, its symbol and its name. A case has its letter alone; the labels of its cells come too when you tick it.
- **[What to ask Claude](docs/prompts.md)**: some fifty examples to copy, from the first box to the labels, with a picture of each sheet once printed.

## 0.11.0, 2026-12-29

- **A list in pictures** (**Every part, in pictures**, in the panel **Labels**): what goes in each place, drawn as on the labels, one place after another on ordinary sheets. To sort first, and stick the labels once all has found its place. A box that holds others says which.

## 0.10.0, 2026-12-29

- **A box that holds other boxes says so on its labels**: "Holds the boxes" or, when it has parts too, "Also holds the boxes", with the code and the colour of each. In the panel **Box**, `Carried in` says where a box is kept; an assistant does it with `pack_boxes`. It can be left out of the labels.

## 0.9.2, 2026-12-29

- The list place by place follows the codes written on the boxes (1, 2, 3… then A1, A2…), printed or in a spreadsheet. It went kind by kind: a box of another size was far from its number.

## 0.9.1, 2026-12-29

- **Much faster with few boxes**: with a single case for several sets, each answer could take twenty seconds; it now takes a moment. No part moves.
- The README gives true to life examples of what to ask Claude, from "I have these sets and this case" to the labels. The skill knows how to start from nothing, and asks for the sizes of the boxes rather than making them up.

## 0.9.0, 2026-12-29

- **The real pictures of the parts** on the labels and the lists, in place of the grey drawings: a box to tick in the panel **Labels**. Each part is in grey, white or black when you have it so, else in a colour that you have.
- **Got from Rebrickable, when you say so**: the page tells how many are not on your computer, and offers to get them, with a link to the terms of Rebrickable. They stay on your computer, in `data/photos`, and are asked for once.
- To have them, make the catalogue again, with `yobrix catalogue`: it now holds their links. It is for the page that `yobrix page` serves; elsewhere, the drawings stay.
- Nothing is printed before every picture is there.
- The README says how to install the two skills in Claude Code, with a message to paste in the Claude Desktop app, and what to ask them. Without Node, Claude asks whether to install it.

## 0.8.0, 2026-12-29

- **A place for the parts whose size is not known**: animals, hair, train tracks. They go with those like them, in the page, the search and the tools of an assistant, as they already did on the labels. "Size not known" is written beside them, for a hand to check. No other part moves.
- A part that has nothing of its category in the boxes goes with its family, on the labels too.
- Sheets of stickers are no longer counted among the parts without a place.

## 0.7.0, 2026-12-29

- **Boxes named after what is in them**: "Slopes", "Bricks 1×2", "Tile 1×4". Short names, in your language, from the menu **Boxes** or the panel **Summary**. The names you wrote are never replaced; those given this way follow what is inside when you ask again.
- An assistant does the same with `name_after_content`.

## 0.6.0, 2026-12-29

- **To be seen**: pictures and films of the page in the README and the documentation, and the project they show, [the playroom](examples/playroom.yobrix.json), with its names, colours and symbols.
- An assistant is told which boxes receive pieces, and how many, when a set is added.
- `yobrix plan … | head` no longer ends with an error, and the search counts without a wrong plural.

## 0.5.0, 2026-12-29

- **With an assistant**: Claude, or any other that speaks MCP, finds a part, adds sets, names the boxes and moves parts. It only reads, unless you say otherwise, and **Undo** takes back what it did.
- **The page in a file**: `yobrix page my-bricks.yobrix.json` writes there at each change, and shows at once what another program writes.
- **In any page**: `Sorter`, `Boxes`, `Finder`, `Sets`, `Rules` and `Labels`, in one file, by a script or as tags such as `<yobrix-boxes>`.
- **In a terminal**: `yobrix do` uses the tools of an assistant, `yobrix list` writes the lists for a spreadsheet.
- **Two skills** for Claude Code: to sort bricks, and to put YoBriX in a page.

## 0.4.0, 2026-12-29

- **Labels to print**, on any face of a box: the bottom of the cells, the top, the sides, under the lid. Each shows a name, the parts, or both, and holds all of its parts.
- **A picture of each part**, in grey, drawn on your computer from LDraw. A part and its printed versions have one. Run `yobrix catalogue` again to have them: the page asks for the new catalogue.
- **The plan of a box** with cells, each one at its place, on A4 in two halves or on A3.
- **Three lists**: every part by number, set by set, and place by place, with what there will be once the sets that stay built are taken apart.
- A panel **Labels**, and `Ctrl+P`. What you choose is kept in the project.

## 0.3.0, 2026-12-29

- **A page to sort in**: your boxes and their cells, with their colours, symbols and names. Light or dark, on a computer or a phone. `npm start` opens it.
- **Move with the mouse**: a cell to another one, or only some parts. A part never goes where it does not fit. Everything is undone and redone.
- **What is put away stays there**: say that a cell is done, and a new set only looks for a place for its own parts. **Make the plan anew** starts again with the rest.
- **Panels** for the sets, the parts, the boxes and the rules, and a search that lights up the cells where a part is.
- **A project opens and saves as a file**, and the browser keeps what you do meanwhile.
- `yobrix page` serves the page on this computer, to this computer only.

## 0.2.0, 2026-12-29

- **Sorting by family**, as one does by hand: plates with plates, a cell for each common part, bags for the large ones. The boxes go from short parts to long ones.
- **Partitions that come out**: a part that is too much for a cell has two, and the plan says which partition to take out. Fixed walls are known.
- **Boxes in a box**: those you carry in a crate take their room from it, and too many of them are told.
- **How many boxes it takes** to mix nothing, at the end of `yobrix plan`.
- **A colour, a symbol and a short code** for each box, kept in the project for the page and the labels to come.
- The box of the figures may be shared with other parts.

## 0.1.0, 2026-12-29

- **A plan of what goes where**, from your sets and your boxes. A part stays with its printed versions, and only goes where it fits.
- **Rules**: a category, a part, a word or a size goes to a box or to some of its cells; the figures together; the smallest parts in the smallest cells.
- **A project in a file**, that says where it is wrong when it is.
- **A catalogue** of 28 496 sets and 64 880 parts, that each computer makes for itself.
- **A command line**: `catalogue`, `new`, `plan` and `where`, in English and in French.
