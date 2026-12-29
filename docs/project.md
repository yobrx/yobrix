# The project file

A text in JSON, whose name ends in `.yobrix.json`. `yobrix new` writes an empty one, and [examples/shelf.yobrix.json](../examples/shelf.yobrix.json) is a
small one. The plan is not in it: it is made again each time. When a field is wrong, nothing is read and its place is told, as `containers[2].count`.

| Field | What it says |
| --- | --- |
| `yobrix` | The version of the format: 1 |
| `name` | The name of the project |
| `sets` | `number` (`10305` or `10305-1`), `quantity`, `isBuilt` when it stays built, `withSpares` to sort its spare parts |
| `containers` | See below |
| `fill` | How much of a cell may be filled, from 0.05 to 1 |
| `grouping` | `category` keeps categories together; `part` puts each part where it is best |
| `rules` | The first one comes first: see [your rules](plan.md#your-rules) |

## A container

| Field | What it says |
| --- | --- |
| `id`, `name` | The rules name it by its `id` |
| `count`, `cells` | How many units there are, and how many cells a unit has |
| `litres` | What a cell holds, filled to the brim |
| `inside` | `length`, `width` and `height` of the inside of a cell, in millimetres; null for a bag |
| `aside` | It is not used for now; `unitsAside` (`[2]`) and `cellsAside` (`["1.3"]`) do so for some of it |
| `unitNames`, `cellNames` | Names, by unit (`"1"`) and by cell (`"1.3"`) |
