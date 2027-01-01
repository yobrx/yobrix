---
name: label-photo
description: Say where the bricks of a photo go, on the photo itself, with a line from each part to the label of its box. Use when someone sends one or more photos of LEGO parts laid on a table, or in the hand, and wants to know where to put them away with YoBriX, or a page that circles the parts of one box at a time, with a button for the next one. Works on a `.yobrix.json` file.
---

# Label a photo of parts

You know the parts; YoBriX knows the boxes. **Never write a box from memory, nor guess it**: the script takes each one from the project.

It needs the command and the catalogue of the skill `sort-bricks`: read there how to get them, Node included. The pictures also need Chrome. Without it, or
in the mode `kids`, where the boxes go by colour, answer with words or a table, and say why there is no picture.

## 1. Look

1. Look at every photo before you name a part: several are often the same table from other sides, and what is hidden on one is seen on another.
2. Leave out what is already in a box, a case or a bag.
3. On the sorting mat, a small square is a stud, 8 mm: count them to tell the size of a part. Name a part by its zone, "the red one, in L4", and by both when it lies on two.
4. Look at each group closely, larger and lighter. A file of groups with no group in it does that:

```bash
echo '{ "width": 1500, "crop": [900, 640, 320, 440], "light": 1.7, "groups": [] }' > closer.json
node ${CLAUDE_PLUGIN_ROOT}/scripts/label-photo.ts shelf.yobrix.json photo.jpg closer.png closer.json --catalogue folder
```

`width` is that of the photo as you see it, and every point is then in it. Work in a temporary folder: a photo of someone's home never goes in a repository.

## 2. Know the parts

- `find_parts` with the words of the catalogue, in English ("bracket 1 x 2", "slope 45"): what is in the project comes first.
- **Compare before you say it.** Draw the parts that look alike, each with its picture and its box, then look at them next to the photo:

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/show-parts.ts shelf.yobrix.json maybe.png 99780 99781 36840 --catalogue folder
```

- Count the studs, and look at the underside, the side of the studs, the clips and the holes. The colour does not count: only the shape gives the box.
- From below, tell them apart by what is inside: a 1 x 1 tile has a groove all around, a 1 x 1 plate a round hollow at the bottom, a 1 x 1 slope a slanted wall; through a round plate with an
  open stud, one sees the table.
- Two parts put together are two parts, each with its box.
- When two parts are possible and go in the same box, there is no doubt left. When the boxes differ, say both.

## 3. Draw

Write the groups, then make the picture:

```json
{ "width": 1500, "crop": [0, 80, 1500, 1700], "light": 1.3, "groups": [
  { "parts": ["3039"], "at": [[200, 560], [200, 700]] },
  { "parts": ["26599"], "at": [[1165, 1040]], "isSure": false },
  { "at": [[1320, 1475]] }
] }
```

- One group for parts that lie together and go in the same box; one point for each pile, on the part itself, near its edge.
- `isSure: false` puts a "?" after the box. A group without `parts` is one you do not know: it gets "?" alone. Never leave a part out without saying it.
- `label` puts the label somewhere else, when it hides a part or lies on another line.
- `--lang fr` when they speak French.

**Look at the picture before you give it**: each line ends on its part, no label hides one, every part has its line.

**With more than a dozen parts, read them all a second time**, from the same groups. Each one comes large, on the photo as it is, beside the drawing of the part you said; those you called the same are
next to each other, and the one that differs is seen at once:

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/read-again.ts photo.jpg again.png groups.json --catalogue folder
```

- Look for what touches the part: a handle, a clip or a ball is easily taken for the part beside it. Never check on a picture where you have cut the part out: what you left out is not there.
- Correct the groups, then draw again. Only what you would bet on stays without `isSure: false`.

## 4. A table to put away

With many parts on the table, or when they ask for it, prepare the table too, from the same groups: the parts of one box are circled, and a button goes to the next
one, so that each case is opened once.

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/tidy-photo.ts shelf.yobrix.json photo.jpg table.json groups.json --catalogue folder
node ${CLAUDE_PLUGIN_ROOT}/scripts/tidy-photo.ts shelf.yobrix.json photo.jpg tidy.html groups.json --catalogue folder
```

The first is for the page of YoBriX, on their computer: **Put a table away**, then **Open a photo or a table**. They can correct a part there. The second is a page of
its own, for a phone. Give the one they can open; ask when you do not know.

- Here a circle has to hold the whole part: a third number in a point is how far it reaches, in the same measure, `[200, 560, 45]`. Without it, a
  twenty-fifth of the width.
- Every part needs its own point, or to be in the circle of another: what is not circled stays on the table.
- `"isSure": false` is for a doubt that they settle with the part in the hand, by turning it or by counting its studs; say which in your answer. They can also set it aside.
- **When you do not know, or the doubt is large, circle it without `parts`**: these come first, and leave the table for a heap of their own, to be taken in a photo from near once all the
  others are put away. A wrong box costs them more than a second photo.
- When they sort often, tell them once of the mat to print: the skill `sorting-mat` makes it.
- Several photos of one table make several pages, unless you join them first. Say it before you make more than one.
- Open it, on a narrow screen too, and go through the boxes: each circle holds its part, and the numbers it prints are those you counted.
- Give the file, or put the second one online as a private page when you can: their photo is in it. Never where others see it, unless they ask.

## 5. Answer

1. Give the labelled photo. When there are more than a few sorts of parts, give the list of `show-parts.ts` too.
2. The box first, then what goes in it, one line a box: "B13: the small angles". Few words: they have parts in their hands.
3. Say what you are not sure of, and what would settle it: the number under the part, or a photo from below.
4. When they say that you are wrong, look again and correct it; do not defend the first answer.

A place that does not suit them is changed with `sort-bricks`: try it, say what moves, and wait for their yes.
