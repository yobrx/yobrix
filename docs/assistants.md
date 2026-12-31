# With an assistant, or a program

Claude, or any assistant that speaks the Model Context Protocol (MCP), can read a project and change it, while you watch the boxes in the page. The same tools
work in a terminal.

![An assistant names a box and swaps two cells: the page shows it at once](images/with-an-assistant.gif)

## The page and the assistant on one file

```bash
npm run yobrix -- page my-bricks.yobrix.json
```

The page then works in this file: each change is written at once, and what another program writes there is shown at once. **Undo** takes back what the assistant
did too. If both write at the same time, the file wins, and yours is one **Undo** away. The panel **Assistant** gives the command that connects one:

```bash
claude mcp add yobrix -- node /path/to/yobrix/src/computer/command-line.ts mcp /path/to/my-bricks.yobrix.json --catalogue /path/to/catalogue
```

What follows `--` is good for any assistant that starts its own servers. Without `--write` at the end, it reads, says what a change would do, and changes nothing.

## The tools

| Tool | What it does |
| --- | --- |
| `read_project`, `read_cells` | The sets, the boxes, the rules and what is missing; what each cell holds |
| `choose_mode` | For children, parents or a collector: what the page shows, and how the assistant speaks |
| `win_star`, `place_colour` | In [the game of the children](kids.md): gives a star; changes the box of a colour |
| `find_parts`, `find_sets`, `read_sets` | Where a part goes; a set of the catalogue; what a set would bring |
| `collect_set` | What to take to build a set, box after box, and what can replace a part that is not found |
| `add_sets`, `change_set` | Adds sets; changes how many there are, and whether they stay built |
| `add_box`, `change_box`, `name_places` | Adds a kind of box; changes it; names boxes and cells, with a colour and a symbol |
| `pack_boxes` | Says that boxes are carried in a larger one, or takes them out |
| `name_after_content` | Gives boxes and cells a short name that says what is in them, but for those that you named |
| `add_rule`, `switch_rule`, `change_sorting` | What goes where, and how everything is sorted |
| `move_parts`, `swap_cells`, `mark_put_away`, `plan_anew` | As with the mouse in [the page](page.md) |
| `undo` | Takes back its last change, unless someone wrote since; only over MCP, with `--write` |

Each one that changes takes `onlyTry`, which says what would happen and changes nothing. None takes out a set, a box or a rule: that is for you, in the page.

## In a terminal

```bash
npm run yobrix -- do my-bricks.yobrix.json find_parts '{"words":"plate 2x4"}'
npm run yobrix -- do my-bricks.yobrix.json add_sets '{"numbers":["31165"],"onlyTry":true}'
npm run yobrix -- list my-bricks.yobrix.json --by place
```

`yobrix tools` tells all of them, with what they take. `yobrix list` writes a list for a spreadsheet, by `number`, by `set` or by `place`. Here nothing takes a
change back: keep a copy.

## The skills

This repository is also a plugin of Claude Code, with four skills: `sorting-mat`, to print [a mat](labels.md#the-sorting-mat) where one lays the parts, `sort-bricks`, to sort, name and print, `label-photo`, to say on a photo where
each part goes and prepare the table that [the page puts away](page.md#a-table-to-put-away), and `embed-yobrix`, to put a piece in a page. The
[README](../README.md#with-claude-code) says how to use them. In Claude Code, then from a copy of it:

```text
/plugin install yobrix --marketplace yobrx/yobrix
```

```bash
claude --plugin-dir /path/to/yobrix
```

## What goes out

YoBriX sends nothing. What an assistant reads, your sets, your boxes and their names, goes to whoever runs it. The page is only served to this computer, and
refuses what another site asks of it.
