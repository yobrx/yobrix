---
name: embed-yobrix
description: Put YoBriX, or one of its pieces, in a web page or an application (plain HTML, React, Vue, PHP…), or compute a sorting plan of bricks in code. Use when someone builds a page that shows where bricks go, their boxes, their sets or labels.
---

# Put YoBriX in a page

Read `docs/embedding.md` of YoBriX first (`${CLAUDE_PLUGIN_ROOT}/docs/embedding.md`): it is the contract, with every option, method and event.

1. Choose the smallest piece that does it: `Finder` (where does this part go), `Boxes`, `Sets`, `Rules`, `Labels`, or `Sorter` for the whole.
2. It needs Node 24 or later: when `node --version` says less, or nothing, ask the person whether to install it, and how, before you do. Then
   `npm install && npm run build` in YoBriX makes `dist/yobrix.js`, one file with nothing to add. Copy it to the site with `dist/THIRD-PARTY.txt` and
   `LICENSE`. When the page needs no drawing, `dist/model/index.js` computes the plan alone.
3. The site also serves the catalogue, the folder that `yobrix catalogue` makes. Its data come from Rebrickable and LDraw: say to the person to read the
   terms of both before it goes on a public site, and show the sentence of credit.
4. Keep `value` from `onChange` where the application keeps its data: YoBriX stores nothing itself.
5. Give the element a height, or the piece takes that of what is in it.

Then look at the page in a browser, narrow and wide: the piece is drawn, a change calls `onChange`, and the console says nothing.
`examples/parts.html` shows several pieces that share a project; `npm run demo` serves it on port 4732.
