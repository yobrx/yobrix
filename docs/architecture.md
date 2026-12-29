# Architecture

Each layer only knows those that the table names. `tests/architecture.test.ts` checks it.

| Folder | Holds | Knows |
| --- | --- | --- |
| `src/model` | the plan, the rules, the catalogue, the project. Pure: no page, no disk, no network, no text | itself |
| `src/lang` | the texts, one file a language | itself |
| `src/i18n` | says a key in a language | `lang` |
| `src/computer` | what needs a computer: the files, the downloads, the command line | `model`, `i18n`, `lang`, Node |

`src/model/index.ts` is what another application takes. The page, when it comes, goes in layers of its own: `controller`, `view` and `browser`.

## In the model

| Folder | Holds |
| --- | --- |
| `src/model/containers` | the boxes, their units and their cells, the partitions that come out, the boxes packed in others |
| `src/model/families` | sorting by family: `place.ts` leads, `common.ts` gives the cells, `loads.ts` cuts a family in boxes |
| `src/model/parts` | the sets of a person, added up in parts |
| `src/model/plan` | the plan: `plan.ts` leads, `spread.ts` fills the cells, `lots.ts` keeps a part with its versions |
| `src/model/rules` | what goes where, as a person says it |
| `src/model/project` | the file, read field by field |
| `src/model/catalogue` | how the catalogue is made, and how it is read |
| `src/model/ldraw` | the size of a part, from its drawing |

## From a set to a cell

1. `openCatalogue` reads the catalogue, and `readProject` the project.
2. `partsOfSets` adds up the parts of the sets.
3. `itemsOf` puts them by category, or one by one.
4. `makePlan` gives each one its cell, and `placesOf` finds a part again.
