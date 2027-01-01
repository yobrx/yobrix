# Labels and lists

Everything is printed from the panel **Labels**, or from the menu **File**. One first sees the sheets as they will be, at their real size.

## The labels

Without any choice, each cell that is not empty has one, of the size of its bottom: its code, its name, and a picture of each part with its number. The
panel then sets what is on them, and on which faces they go.

| Face | One for | What it needs to know |
| --- | --- | --- |
| Top, under the box, under the lid | each box | its length and its width from outside |
| Front, back, left side, right side | each box | its height from outside too |
| Bottom | each cell | nothing; the inside gives its size, else a sheet of A4 is taken |
| Walls | each cell | the inside of the cell |

On each face goes the name, the parts, or both. The outside of a box is set in the panel **Box**. What slides inside is a little smaller, by the play
one sets. Under a label that does not go at the bottom, a line says where it goes, out of what is cut.

- **No part is left out.** Those without a known size, and those of the sets that stay built, are on the label of the cell where they will go: that of
  their versions, else the one a rule gives them, else the one that has the most of their category, else of their family.
- **A part and its versions have one picture**, under the number without a print; one for each can be asked for.
- **All of them hold**: the pictures are as large as the label allows. When even the smallest have no room, the numbers go first, and the page says so.

## The plan of a box

On the top of a box with cells, and under its lid, each cell is drawn at its place, once one has said where the cells are. On A4, a plan that is too
large is printed in two halves, to put side by side; on A3, most hold in one.

![The plan of a case, each cell at its place](images/lid.webp)

## A box that holds other boxes

In the panel **Box**, `Carried in` says in which larger box this one is kept. The labels of the larger one then say so, with the code and the colour of
each box inside, even when it holds no loose part.

## The other sheets

| Sheet | What it is for |
| --- | --- |
| One small label for each box | To tell the boxes apart at once: all of them on a sheet or two, with the letter alone for a case. Those of its cells are there when you tick it |
| Every part, by number | To find where a part goes |
| Every part, set by set | To take a set apart, or to build it again |
| Every part, place by place | To know what a box holds |
| Every part, in pictures | To sort with it in hand, before you stick any label |
| Decision tree | A part in the hand, and you do not know its box: answer the questions, on its shape then its size, until you get there. The tabs at the right edge say which families are on each sheet |

`12` is what there is to sort now. `12 / 30` is now, then once the sets that stay built are taken apart too.

![Every part, place by place](images/list.webp)

## A few parts, in one picture

With some parts in the hand and their numbers known, a script draws where they go: each part with its size, then the label of its box. After `:`, a note
of yours, as its colour. It needs Chrome, takes the photos you already have, and downloads nothing.

```bash
node scripts/show-parts.ts my-boxes.yobrix.json where.png 3001 2357:red
```

![Four parts, each with its size and an arrow to the label of its box](images/where-they-go.webp)

## On a photo of the table

Lay parts on a table, take a photo, and give it to Claude: the skill `label-photo` draws a line from each part to the label of its box. Claude says which
part is which, and may be wrong; the boxes come from your project. The same script takes the numbers and the points from a file, which its first lines describe:

```bash
node scripts/label-photo.ts my-boxes.yobrix.json table.jpg where.webp groups.json
```

![A photo of parts, with a line from each one to the label of its box](images/on-a-photo.webp)

**To put them away with fewer trips**, ask Claude for the table to open in [the page](page.md#a-table-to-put-away), or, for a phone, for a page of its own. The photo goes dark, and only the parts of one box stay lit and circled;
**Put away, next** goes to the next box, case after case. It remembers where you were, on the device you use. The first line makes the table for the page, where a
part can be corrected; the second one makes a page in one file, that asks for nothing and can be sent to a phone:

```bash
node scripts/tidy-photo.ts my-boxes.yobrix.json table.jpg table.json groups.json
node scripts/tidy-photo.ts my-boxes.yobrix.json table.jpg tidy.html groups.json
```

**To check the names before you trust them**, this one shows each part large, as it is on the photo, beside the drawing of the part it was said to be. A handle that was taken for the part next to it is seen there:

```bash
node scripts/read-again.ts table.jpg again.png groups.json
```

The photo is in all these files: whoever you give one to sees your table. Where and when it was taken is not in them.

## The sorting mat

A squared mat, to lay the parts on before the photo: twelve sheets of A4 to print in colour and to tape together, 77 cm on each side. The first sheet says how, with a
ruler to check the size. It needs Chrome:

```bash
node scripts/sorting-mat.ts mat.pdf
```

![A sheet of the mat: slanted lines, squares of a stud, zones with a name, and a black mark](images/sorting-mat.webp)

- A small square is a stud, 8 mm: one reads the size of a part on the photo.
- Each large zone has a name, from G1 to T12, written twice: "the red one, in L4". A small table takes the sheets 1, 2, 4 and 5.
- The slanted lines show the clear parts, and the mauve the white ones.
- The black mark of each sheet, of the ArUco dictionary 4X4_50, lets a program straighten a photo taken from the side. YoBriX does not do it yet.

## At the printer

Ask for a scale of 100 %, and no margins: each sheet says its own size. Chrome and Edge print each sheet at its size, the large ones too; other browsers
may put all of them on the same paper. To keep a file, choose PDF as the printer.

## The pictures

They are drawn on your computer by `yobrix catalogue`, in grey, from the drawings of [LDraw](https://www.ldraw.org). A part without a drawing, often an
animal or hair, has its name instead.

**Real pictures of the parts**, in the panel, shows those of [Rebrickable](https://rebrickable.com) in their place, on the lists too: in grey, white or black
when you have the part so, else in a colour that you have. The page says how many are not on your computer, and offers to get them: nothing is asked of
Rebrickable before you press. What is known of a collection there is the numbers of its parts, and nothing of you. The pictures stay in `data/photos`; read
[its terms](https://rebrickable.com/terms/) before you give them to others. If it stops on the way, ask again: only those that are missing are asked for.

It is for the page that `yobrix page` or `npm start` serves, with a catalogue made by version 0.9 or later.
