# The project file

A text in JSON, whose name ends in `.yobrix.json`. `yobrix new` writes an empty one, and [examples/shelf.yobrix.json](../examples/shelf.yobrix.json) is a
small one. The plan is not in it, but for the cells of `held`: it is made again each time. When a field is wrong, nothing is read and its place is told, as `containers[2].count`.

| Field | What it says |
| --- | --- |
| `yobrix` | The version of the format: 1 |
| `name` | The name of the project |
| `mode` | For whom it is, `kids`, `parents` or `collector`: what [the page](page.md#for-children-parents-or-collectors) shows. Left out, all is shown. The plan does not depend on it |
| `colourBoxes` | For [children](kids.md), the colours that stay in their box: `{ "red": { "container": "crate", "unit": 1 } }` |
| `play` | The game: `stars`, from 0 to 3 for each colour, and `cups`, how many times everything was put away |
| `sets` | `number` (`10305` or `10305-1`), `quantity`, `isBuilt` when it stays built, `withSpares` to sort its spare parts |
| `withUsual` | There are other parts than those of the sets: [the usual ones](plan.md#the-usual-parts) are counted too |
| `containers` | See below |
| `fill` | How much of a cell may be filled, from 0.05 to 1 |
| `grouping` | `category` keeps categories together; `part` puts each part where it is best |
| `families` | Sorts by family; left out, it does not: see [sorting by family](families.md) |
| `rules` | The first one comes first: see [your rules](plan.md#your-rules) |
| `labels` | What was chosen for the labels: see below |
| `held` | The cells that do not move any more: see below |

## A container

| Field | What it says |
| --- | --- |
| `id`, `name` | The rules name it by its `id` |
| `count`, `cells` | How many units there are, and how many cells a unit has |
| `litres` | What a cell holds, filled to the brim |
| `inside` | `length`, `width` and `height` of the inside of a cell, in millimetres; null for a bag |
| `aside` | It is not used for now; `unitsAside` (`[2]`) and `cellsAside` (`["1.3"]`) do so for some of it |
| `unitNames`, `cellNames` | Names, by unit (`"1"`) and by cell (`"1.3"`) |
| `autoNames` | Those of these names that were given after what is inside, without their codes. One that you change is yours, and stays |
| `unitCodes`, `cellCodes` | What is written large on a label, when it is not the name: `"A"`, `"A3"` |
| `removable`, `walls`, `joined` | The partitions that come out: see [partitions](families.md#partitions-that-come-out) |
| `packedIn` | The units carried in another box, `{ "1": { "container": "crate", "unit": 1 } }`: they take their room from the parts there |
| `top` | `length` and `width` of a unit seen from above, from outside, and its `height`, that only the labels of its sides need |
| `marks` | By unit, `colour`, `symbol`, `shade` from 1 to 8 and `isPale`: what tells a box from another at a glance |
| `layout` | Where the cells are, row by row, a dot for a hole: `6 / 6 / 2 . . 2` |

## What is chosen for the labels

All of it may be left out; [labels and lists](labels.md) tells what each one does.

| Field | What it says |
| --- | --- |
| `faces` | By container, what is on each face: `{ "case": { "top": "both", "wallFront": "title" } }`, with `title`, `pieces` or `both` |
| `paper`, `margin` | `A4` or `A3`, and the margin of the sheets in millimetres |
| `play` | What is left around a label that slides inside, in millimetres |
| `withBadge`, `withName`, `withNumbers`, `withQuantities` | What is on them |
| `withVariants`, `withBuilt`, `withEmpty` | A picture for each version, the parts of the sets that stay built, the empty cells |
| `withPhotos` | The real pictures of the parts, those that are on the computer, in place of the drawings |
| `withBoxes` | The boxes carried in this one, by their codes: see `packedIn` |
| `withPlan`, `onePerPage` | The plan of the box on its top, and each label alone on a page of its size |

## A cell that stays

| Field | What it says |
| --- | --- |
| `container`, `unit`, `cell` | Which cell it is; the first one, for cells made one |
| `span` | How many cells are one there |
| `parts` | How many of each part, by number: `{ "3001": 12 }` |
| `isDone` | It is put away for good: making the plan anew does not move it |
