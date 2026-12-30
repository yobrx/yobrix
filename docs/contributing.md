# Contributing

## How the code is written

- English for names, comments, tests and issues; the documentation in English and in French, page for page.
- A file starts with one sentence that says what it is about. A comment says why, never what the code already says.
- No text for a person in the code: a key, and its words in `src/lang`, in every language.
- The model is pure and knows nothing of what is around it. What comes from outside is `unknown` until it is checked.
- No package is added without asking first.
- Files are named `kebab-case.ts`, and lines hold in 140 characters.

## The limits

`tests/quality.test.ts` keeps them, and `npm run quality` shows how near they are: 300 lines of code a file, 60 a function, 20 ways through it, 4 blocks one
in the other, 6 parameters, no 60 words written twice, nothing given to nobody, no file of the model without a test.

`tests/quality.known.json` is for what is over a limit. It is empty, and stays so.

## A plan must not change by accident

People print labels from a plan. When the engine changes, the plans of before must stay the same, to the last digit, unless changing them is the aim: it
is then said in the changelog.

## The pictures

`npm run build`, then `npm run pictures` takes them all again, and films the gestures, in both languages, in the page as it is; with names, only those. Their
project is `examples/playroom.yobrix.json`: never one's own. It needs Chrome, ffmpeg, Poppler and the catalogue. Look at each one before it is given.

## Checking

```bash
npm run typecheck && npm run build && npm test
npm run hooks
```

The second line, once, has Git check before each commit and each push.
