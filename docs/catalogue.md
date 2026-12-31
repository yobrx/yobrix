# The catalogue

YoBriX has to know what each set holds and how large each part is. Neither is in this repository: `yobrix catalogue` makes them on your computer.

- **Rebrickable** gives [its lists](https://rebrickable.com/downloads/) of sets, parts and inventories to download, some 16 MB. Read
  [its terms](https://rebrickable.com/terms/) before you give a catalogue to others, or put one on a site.
- **LDraw** gives [its parts library](https://library.ldraw.org), 146 MB, under CC BY 2.0 or 4.0: whoever shows its sizes or its drawings names it.

The files are kept in `data/sources`, and only those that are missing are downloaded. To have newer ones, take the old ones out and start again.
`--from` reads them elsewhere, and `--to` writes the catalogue elsewhere.

## What a set holds

The first version of its list, with the parts of its figures and of the sets it is made of. Spare parts are counted apart.

## How large a part is

The box around its drawing. When a part has none, that of the part it is a version of is taken, then that of a simpler number: a printed head is as large
as a plain one. 26 095 parts out of 64 880 have no size, mostly gear, stickers and Duplo: they are told apart, and are in no cell.

## What a part looks like

Its drawing, in grey, seen from above and from the side. 5 793 pictures do for all the sets: a part and its prints have the same. They take most of the time
of `yobrix catalogue`, some two or three minutes.

`photos.json.gz` (1.2 MB) holds the links of the real pictures, as Rebrickable gives them in its lists, for each colour of a part. The pictures themselves are not in
the catalogue: [the page gets those of your parts](labels.md#the-pictures) when you say so.

## Its files

`catalogue.json.gz` (1.5 MB) holds the parts, the colours and the names of the sets. What the sets hold is cut in 256 files, `sets-0.json.gz` to
`sets-255.json.gz`, some 25 KB each: a page only reads those of its sets. The
pictures of the parts are in `pictures-0.json.gz` and the 90 after it, 23 MB for the whole catalogue: the parts that the most sets have come first, so
that a page reads few of them. `openCatalogue` is given the way to read a file, and unpacks it itself.

`usual.json.gz` (8 KB) holds [the usual parts](plan.md#the-usual-parts), counted when the catalogue is made. With a catalogue made before version 0.15.0, they are counted from the sets when they are needed.

`alike.json.gz` (14 KB) says which parts can stand for one another, as Rebrickable does. Without it, in a catalogue made before version 0.18.0, [collecting a set](page.md#a-set-to-collect) proposes fewer replacements.
