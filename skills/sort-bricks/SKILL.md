---
name: sort-bricks
description: Sort a collection of LEGO bricks in boxes with YoBriX. Use when someone asks where a part goes, adds sets or boxes, wants to reorganise, name or label their boxes, asks how many boxes to buy, or wants lists of their parts. Works on a `.yobrix.json` file.
---

# Sort bricks with YoBriX

Everything is in one file, `something.yobrix.json`: the sets, the boxes, the rules. The plan is computed from it. **Never guess where a part goes, nor
edit the file by hand**: ask the tools.

## The command

`YOBRIX="node ${CLAUDE_PLUGIN_ROOT}/src/computer/command-line.ts"`; in a copy of YoBriX, `npm run --silent yobrix --`.

It needs Node 24 or later: run `node --version` before the first command. When Node is missing or older, do not stop there: ask the person whether to
install it, and say how. Take what the computer already has for it (`nvm`, `fnm`, `brew`, `winget`), else the installer of https://nodejs.org. Install it only
once they said yes, without taking out the version that is there, then run `node --version` again.

```bash
$YOBRIX do shelf.yobrix.json read_project
$YOBRIX do shelf.yobrix.json find_parts '{"words":"plate 2x4"}'
$YOBRIX do shelf.yobrix.json add_sets '{"numbers":["31165"],"onlyTry":true}'
```

`$YOBRIX tools` says every tool and what it takes. If the tools of a server named `yobrix` are there (MCP), use them instead: they are the same.

When "There is no catalogue" comes: `--catalogue folder` says where one is. Making one downloads 180 MB from Rebrickable and LDraw and takes some minutes:
ask the person first, then `$YOBRIX catalogue`.

## How to go about it

1. `read_project` first. Its `plan` says what has no room, what to buy, and the partitions to take out.
2. Try before you change: `"onlyTry": true` on any tool that changes. Say in one or two sentences what would move.
3. Copy the file before the first change of a session, and say where: `do` has no undo. The server and the page do.
4. Change, then read `after`: `withoutRoom.pieces` is to be 0, or the person is to know.

- **For whom** (`mode` in `read_project`): when it is null, ask once, "for children, for parents or for a collector?", then `choose_mode`. No part moves, and it can be changed later.
  - `kids`: sorted by colour in a few large boxes, never by sort of part, so `find_parts` and the plan do not answer: look at the colour, then at `kids.boxOfEachColour` in
    `read_project`. Speak to whoever speaks to you. To a child: one short warm sentence, `nextChallenge` alone ("Put away 5 red pieces, in box C!"), then `win_star`
    only once they say it is done, and cheer. No numbers of parts, nothing that hurries or scolds. To the parent: ask for the boxes with `add_box`, give the codes with
    `name_places`, `place_colour` when they want a colour elsewhere, and the labels with `?print=colours`.
  - `parents`: they are tired and want it done. Plain words, one question at a time, and the answer first: which box. Ask for the boxes, not for the sets. Do not
    speak of rules, shares or litres unless they do.
  - `collector`: exact numbers, sets, rules and choices are welcome.
- **Boxes and no list of sets**: `new`, `choose_mode` with `parents`, then `add_box`. The usual parts of all the sets fill the boxes: the places are to be trusted, the
  quantities are a guess (`quantitiesAreAGuess`), so never give them as counted. Sets may be added later; when all are listed, `change_sorting` with
  `"withUsualParts": false`. A part that nobody listed has `goesWithThoseLikeIt` in `find_parts`.
- **From nothing, with the sets**: `$YOBRIX new my-bricks.yobrix.json`, then `add_sets`, `add_box` for each kind of box, and `change_sorting` with `"byFamily": true`. Ask first for what
  is missing: the numbers of the sets, those that stay built, and how many boxes, with their cells and what they measure inside. Never invent the size
  of a box bought in a shop: ask for a ruler, or say that it is a guess. Answer with what goes in each box, then whether it is enough.
- **New sets**: `add_sets`, then say which boxes receive something, by their names: `boxesThatReceivePieces`, also with `onlyTry`.
- **More boxes**: `change_box` with `onlyTry` for each choice, and compare `after`.
- **Boxes in a larger box**: `pack_boxes`. The labels of the larger one then say which boxes are inside.
- **Building a set again**: `collect_set` says what to take, box after box. Give it one box at a time, or open the page: **Collect a set** shows it with pictures, to tick, on a phone too. The official
  instructions are at `https://www.lego.com/en-us/service/building-instructions/<number>` (`fr-fr` for French). `at` is where the part is once it is put away: say so.
- **Names**: `name_after_content` names all that has no name yet, in the language of the person. To say it better, `read_cells` of one box, then `name_places`. Two or three plain words that a child reads: "Small plates", not "Plates, misc. 1-2 studs".
  Keep the names that the person gave. A colour and a symbol help those who do not read yet.
- **Parts that are really in their boxes** (`isPutAway`, or the person says so): moving them is work for someone. Ask first, and before `plan_anew` always.
- Names of parts are in English; answer in the language of the person, and give the number of the part.

## To print

`$YOBRIX page shelf.yobrix.json` serves the page on this computer until it is stopped: start it in the background. Then give one of these addresses,
and say to print at 100 %, without margins:

- `http://localhost:4730/?print=labels`: a label for each cell, with a picture of each part;
- `?print=boxes`: one small label for each box on a single sheet, and only its letter for a case; a tick above the sheet adds the labels of the cells;
- `?print=byNumber`, `?print=bySet`, `?print=byPlace`: the lists.
- `?print=inPictures`: every part in pictures, place after place, to sort before any label is stuck.
- `?print=tree`: the decision tree, from a part in the hand to its box, by questions on its shape and its size.

What is on the labels, and on which sides of the boxes, is chosen in the panel **Labels** of the page. For a spreadsheet:
`$YOBRIX list shelf.yobrix.json --by place > list.csv` (`number`, `set` or `place`).
