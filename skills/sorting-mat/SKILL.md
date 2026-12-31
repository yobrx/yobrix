---
name: sorting-mat
description: Make the sorting mat of YoBriX, a squared mat to print on A4 and tape together, on which one lays LEGO parts before taking a photo of them. Use when someone asks for a mat, a grid or a squared sheet to sort bricks on, wants to print it again, or takes photos of parts that are hard to tell apart or to point at. Reading a photo of parts is the skill `label-photo`.
---

# Make a sorting mat

Twelve sheets of A4, 77 cm on each side once taped: squares of a stud (8 mm), zones of eight studs with a name from G1 to T12, and a black mark on each sheet. It is the
same mat for everyone: it takes no project and no catalogue.

It needs Node 24 or later and Chrome; when Chrome is not found, give its place in `CHROME`. Without Chrome, say that it cannot be made here.

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/sorting-mat.ts mat.pdf --lang en
```

`--lang`: the language they speak, `en` or `fr`.

## Before you give it

Open the PDF: thirteen pages of A4, lying down; the first says how to put the mat together, the others have their zones, their name on the left and their mark.

## What to tell them

The first page says it all; repeat only what spoils a mat:

1. Print in colour at 100 %, "Actual size", and measure the ruler of the first page: 10 cm.
2. Cut only the edges that say so, and tape from below: tape shines on photos.
3. For a small table, the sheets 1, 2, 4 and 5 are enough.

The square is made for the parts and stays the same: when they ask for another size of sheet or of zone, say that the script does not do it.

## Then

Parts spread on it with some room between them, and photos from above, one for every four sheets or so, that overlap. Then `label-photo` says where each part goes.
