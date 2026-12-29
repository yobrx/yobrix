# Sorting by family

`families`, in a project, sorts as a person would by hand: what looks alike is together, and one knows which box to open without counting. Without it,
every cell is filled to the same share: see [how a plan is made](plan.md).

```json
"families": { "commonFrom": 25, "commonUpTo": 2 }
```

| Field | What it says |
| --- | --- |
| `commonFrom` | From how many of them a part has a cell of its own |
| `commonUpTo` | The volume in cm³ beyond which it never has one; 0 for no limit |
| `common`, `boxes`, `bulk` | The container of the common parts, that of the families, that of the large parts. Those not named are chosen |
| `moved` | The categories you put in another family: `{ "Rock": "bricks" }` |

![The rules of the page, with the sorting by family](images/rules.webp)

## The steps

1. Your rules, in their order. The rule `small` is passed over: the smallest cells are for the common parts.
2. A part that a rule placed is joined by the rest of it, as long as there is room.
3. **The common parts** have a cell each, the smallest parts first when cells run out. A part that is too much for one has two, if the partition comes out.
4. **Each family has its boxes**, from the shortest parts to the longest, all those of a length together when it does not take one box more.
5. **The large parts** have the bags: large plates, windows, wheels and the rest.
6. What overflows goes to the containers in reserve, which have no other use. Then, as a last resort, things are mixed where there is room.

The boxes follow each other in the order of the families, and are not numbered again.

## The families

`plates`, `plates-special`, `plates-shaped`, `tiles`, `bricks`, `bricks-special`, `slopes`, `curves`, `technic`, `bars`, `nature`, `figures`,
`large-plates`, `windows`, `wheels`, `misc`. Each category of the catalogue has one, written in `src/model/families/families.ts`. A plate that is four
studs wide is always a large plate.

## Partitions that come out

With `removable`, the partition between two neighbouring cells of a container comes out: 1 and 2, 3 and 4. `walls` names the cells that a fixed wall
follows, and the pairs are counted again from there. The cell left alone between a pair and a wall may join the pair: three cells are then one.

The plan tells which partitions to take out. Once it is done, write the cell in `joined`, as `"1.4"`: nothing moves, and it is no longer asked.

## What to buy

`needsOf` makes the plan again with as many boxes as one likes, and tells how many serve. `yobrix plan` says it at the end.
