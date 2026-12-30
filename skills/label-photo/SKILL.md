---
name: label-photo
description: Say where the bricks of a photo go, on the photo itself, with a line from each part to the label of its box. Use when someone sends one or more photos of LEGO parts laid on a table, or in the hand, and wants to know where to put them away with YoBriX. Works on a `.yobrix.json` file.
---

# Label a photo of parts

You know the parts; YoBriX knows the boxes. **Never write a box from memory, nor guess it**: the script takes each one from the project.

It needs the command and the catalogue of the skill `sort-bricks`: read there how to get them, Node included. The pictures also need Chrome. Without it, or
in the mode `kids`, where the boxes go by colour, answer with words or a table, and say why there is no picture.

## 1. Look

1. Look at every photo before you name a part: several are often the same table from other sides, and what is hidden on one is seen on another.
2. Leave out what is already in a box, a case or a bag.
3. Look at each group closely, larger and lighter. A file of groups with no group in it does that:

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

## 4. Answer

1. Give the labelled photo. When there are more than a few sorts of parts, give the list of `show-parts.ts` too.
2. The box first, then what goes in it, one line a box: "B13: the small angles". Few words: they have parts in their hands.
3. Say what you are not sure of, and what would settle it: the number under the part, or a photo from below.
4. When they say that you are wrong, look again and correct it; do not defend the first answer.

A place that does not suit them is changed with `sort-bricks`: try it, say what moves, and wait for their yes.
