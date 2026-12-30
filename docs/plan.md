# How a plan is made

`makePlan` takes what is to sort, the containers and the rules, and gives what each cell receives. The same things always give the same plan: nothing
is drawn at random, and the language changes nothing.

## Three rules that never bend

- **A part only goes where it fits.** Its three measures, turned at best, are within those of the cell.
- **A part whose size is not known goes with those like it**: its versions, else where a rule sends it, else most of its category, else its family. It
  counts for no room and moves nothing; whether it goes in is for a hand to check. Sheets of stickers are not sorted.
- **A part and its printed versions are in one cell**, all colours together, unless no cell can hold them whole or none has the room left. `split`
  tells which ones are cut, and `forced` those that no cell could have held.

## The steps

With `families`, steps 2 to 4 are others: see [sorting by family](families.md).

1. The rules, in their order. Each one takes its parts and its cells before the next.
2. The rest is spread: every cell is filled to the same share, the largest categories in the largest cells, a category in cells that follow each other.
3. What found no room is tried again in every cell that no rule keeps.
4. The units and the cells are numbered by the alphabet of their categories, but for those a rule names.
5. What still has no place is told, with the reason: `size`, `room` or `rule`; and how many units of each container would do.

`fill` is how much of a cell may be used. Bricks leave holes between them, and a hand has to go in: 0.75 is a good start.

## The usual parts

With `withUsual`, for whoever does not list all their sets, the parts of the sets are not alone: the 1500 kinds seen the most in the sets since 2005 are added, in their usual
proportions. The boxes say how many: 60 % of the room of a box, 40 % of that of a case, less what the parts of the sets take. A small room only gets the most usual kinds.

The quantities are then a guess. When the boxes or the sets change, they change too, and the plan with them, but for [what does not move any more](#what-does-not-move-any-more).

## Your rules

| Kind | What it does |
| --- | --- |
| `place` | Parts of a category, of a number, with a word in their name or that hold in a size go to a container, or to some of its units and cells |
| `figures` | The heads, the bodies, the hair and the tools of figures go together in one unit; with `isShared`, other parts may go in the room they leave |
| `small` | The smallest parts, whatever their category, go to the smallest cells |

With `only`, what does not fit in the place of a rule goes nowhere else. With `reserve`, nothing else goes in that place.

## What does not move any more

With `held`, the cells it names first take the parts it says, as long as there are some left, and the steps only deal with the rest. A held unit keeps
its number. The [page](page.md#the-plan-that-stays) fills it as soon as something is put away or moved.
