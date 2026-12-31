# Architecture

Each layer only knows those that the table names. `tests/architecture.test.ts` checks it.

| Folder | Holds | Knows |
| --- | --- | --- |
| `src/model` | the plan, the rules, the catalogue, the project. Pure: no page, no disk, no network, no text | itself |
| `src/lang` | the texts, one file a language | itself |
| `src/i18n` | says a key in a language | `lang` |
| `src/told` | says a plan, a rule or a box in words | `model`, `i18n` |
| `src/assistant` | the tools of an assistant: what each one takes, and does with a project | `model`, `told`, `i18n` |
| `src/computer` | what needs a computer: the files, the downloads, the command line, the servers of the page and of an assistant | `model`, `told`, `assistant`, `i18n`, `lang`, Node |
| `src/browser` | what needs a browser: the project as a file, or one shared with other programs; what is kept between two visits | `model` |
| `src/controller` | what the page does: the history, the search, what one drags, the menus, the keys | `browser`, `model`, `told`, `i18n`, React |
| `src/view` | what the page shows, and nothing else | `controller`, `model`, `told`, `i18n`, React |
| `src/parts` | the pieces for other pages, and their tags | `view`, `controller`, `browser`, `model`, `i18n`, React |
| `src/app` | puts the page together | `view`, `controller`, `browser`, `model`, `i18n`, React |

`src/model/index.ts` is what another application takes: it needs no package, React is only for the page. `src/controller/zones.ts` says which zones are
shown: a piece is the page with some of them only, never a copy of it.

## In the model

| Folder | Holds |
| --- | --- |
| `src/model/colours` | for children: the colours in the boxes, `boxes.ts`, and the game, `play.ts` |
| `src/model/containers` | the boxes, their units and their cells, the partitions that come out, the boxes packed in others |
| `src/model/families` | sorting by family: `place.ts` leads, `common.ts` gives the cells, `loads.ts` cuts a family in boxes |
| `src/model/parts` | the sets of a person, added up in parts |
| `src/model/picking` | what a model needs, `needs.ts`, what can take the place of a part, `instead.ts`, and how near two colours are, `shades.ts` |
| `src/model/plan` | the plan: `plan.ts` leads, `spread.ts` fills the cells, `lots.ts` keeps a part with its versions, `held.ts` what does not move any more |
| `src/model/table` | the parts laid on a table, on a photo of it, and those that are put away |
| `src/model/rules` | what goes where, as a person says it |
| `src/model/project` | the file, read field by field; `changes.ts` and `moves.ts` give the project of after, and never touch that of before |
| `src/model/catalogue` | how the catalogue is made, and how it is read |
| `src/model/ldraw` | the size of a part and its picture, from its drawing |
| `src/model/print` | the labels and the lists: `contents.ts` says what is in each cell, `labels.ts` leads, `pack.ts` fills the sheets, `fit.ts` says how large things are, `decision-tree.ts` asks the questions, `tree-pages.ts` shares them between the sheets |

## From a set to a cell

1. `openCatalogue` reads the catalogue, and `readProject` the project.
2. `partsOfSets` adds up the parts of the sets.
3. `itemsOf` puts them by category, or one by one.
4. `makePlan` gives each one its cell, and `placesOf` finds a part again.

In the page, `src/controller/work.ts` does it again at each change, and `src/controller/desk.ts` gives all of it to what is drawn.
