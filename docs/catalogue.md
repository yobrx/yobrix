# The catalogue

YoBriX has to know what each set holds and how large each part is. Neither is in this repository: `yobrix catalogue` makes them on your computer.

- **Rebrickable** gives [its lists](https://rebrickable.com/downloads/) of sets, parts and inventories to download, some 16 MB. Read
  [its terms](https://rebrickable.com/terms/) before you give a catalogue to others, or put one on a site.
- **LDraw** gives [its parts library](https://library.ldraw.org), 146 MB, under CC BY 2.0 or 4.0: whoever shows its sizes names it.

The files are kept in `data/sources`, and only those that are missing are downloaded. To have newer ones, take the old ones out and start again.
`--from` reads them elsewhere, and `--to` writes the catalogue elsewhere.

## What a set holds

The first version of its list, with the parts of its figures and of the sets it is made of. Spare parts are counted apart.

## How large a part is

The box around its drawing. When a part has none, that of the part it is a version of is taken, then that of a simpler number: a printed head is as large
as a plain one. 26 095 parts out of 64 880 have no size, mostly gear, stickers and Duplo: they are told apart, and are in no cell.

## Its files

`catalogue.json.gz` (1.5 MB) holds the parts, the colours and the names of the sets. What the sets hold is cut in 256 files, `sets-0.json.gz` to
`sets-255.json.gz`, some 25 KB each: a page only reads those of its sets. `openCatalogue` is given the way to read a file, and unpacks it itself.
