---
name: check
description: Check a change of YoBriX before it is committed or shown. Use at the end of any change of the code, before a commit, and before saying that something works.
---

# Check a change

1. `npm run typecheck && npm run build && npm test`. When `tests/quality.test.ts` fails, cut the code as it says; never add to `tests/quality.known.json`.
2. If `src/model/plan` or `src/model/rules` changed: make the plan of [the example](../../../examples/shelf.yobrix.json) before and after, with a catalogue in `data/catalogue`, and compare
   them. A part that moves is a bug, unless it is the aim of the change, which is then told to the user.
3. If the catalogue changed: `npm run yobrix -- catalogue` again. The numbers of sets, of parts and of measured parts must not go down.
4. If `src/assistant` or a server changed: `npm run yobrix -- do` on a copy of the example, and the page opened with this copy sees it.
5. If an export changed: `npm run build`, then take it from `dist/model/index.js`.
6. If the page changed: `npm start`, then try it in a browser with [the example](../../../examples/shelf.yobrix.json), in the light and in the dark, on a narrow screen and
   with the keys. A test does not see what a mouse does. Then `npm run demo`: the pieces in another page, that nothing of it reaches.
7. Read the whole diff again: a text left in the code, something written twice, a comment that repeats the code, a test that would pass without the change.

Say what was checked and what was not. A test that fails is told, never skipped.
