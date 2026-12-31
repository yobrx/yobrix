# In another page

Each piece of YoBriX can be shown in any page, alone or with others, by one JavaScript file with nothing to add: no framework, no style sheet, no server.
`npm run build` makes it, `dist/yobrix.js`, 153 KB packed. `npm run demo` shows [examples/parts.html](../examples/parts.html) at `http://localhost:4732`.

| Class | Tag | What it shows |
| --- | --- | --- |
| `Sorter` | `<yobrix-sorter>` | Everything: the menus, the boxes and the panels |
| `Boxes` | `<yobrix-boxes>` | The boxes, and what is in the cell one looks at |
| `Finder` | `<yobrix-finder>` | Where does this part go? |
| `Sets` | `<yobrix-sets>` | The sets, to add and to change |
| `Rules` | `<yobrix-rules>` | The rules, and the sorting by family |
| `Labels` | `<yobrix-labels>` | What is on the labels, the lists, and the way to the printer |

They are all in one file, because nearly all of it is what they share.

## By a script

```html
<div id="boxes" style="height: 500px"></div>
<script type="module">
  import { Boxes } from './yobrix.js';

  const boxes = new Boxes(document.getElementById('boxes'), {
    catalogue: '/catalogue/',
    project: await (await fetch('/mine.yobrix.json')).text(),
    onChange: (project) => save(project),
  });
</script>
```

| Option | What it says |
| --- | --- |
| `catalogue` | The address of the folder made by `yobrix catalogue`, or what `openCatalogue` gave |
| `project` | A [project](project.md), or the text of its file; an empty one without it |
| `lang` | `en` or `fr`; without it, that of the page |
| `theme` | `light`, `dark` or `asComputer`; `light` without it |
| `fetch` | Replaces that of the browser for the catalogue, to add headers |
| `onChange(project)` | The person changed something: keep it, YoBriX does not |
| `onLook(place)` | The person looks at a cell: `{ container, unit, cell }`, or null |
| `onError(error)` | The catalogue cannot be read |

| Method | What it does |
| --- | --- |
| `value` | Reads or sets the project. To set it does not call `onChange` |
| `ready` | A promise: the piece is drawn, and can be driven |
| `look(place)`, `search(words)` | Shows a cell; asks where a part is |
| `undo()`, `redo()` | As in the menus |
| `theme` | Reads or changes it |
| `destroy()` | Takes the piece out of the page |

Several pieces share a project when each gives its `value` to the others in `onChange`. The catalogue of one address is only read once.

## By a tag

```html
<script type="module" src="/yobrix.js"></script>
<yobrix-finder project="/mine.yobrix.json" catalogue="/catalogue/" lang="fr" theme="asComputer"></yobrix-finder>
```

It tells the page the same things by events: `yobrix:ready`, `yobrix:change` (`event.detail.value`), `yobrix:look` (`event.detail.place`) and `yobrix:error`.
The piece itself is its property `yobrix`. With a `name`, it is a field of the form around, that sends the project once it is changed.

## In React and the others

A piece is made when the element is there, and destroyed when it goes:

```tsx
import { useEffect, useRef } from 'react';
import { Boxes } from 'yobrix/parts';

export function MyBoxes({ project, onChange }) {
  const place = useRef(null);
  useEffect(() => {
    const boxes = new Boxes(place.current, { catalogue: '/catalogue/', project, onChange });
    return () => boxes.destroy();
  }, []);
  return <div ref={place} style={{ height: 500 }} />;
}
```

## Its look

The styles of the page do not reach a piece, nor the other way round. It takes the height of the element around, or that of what is in it when this one has none,
and arranges itself by its own width. These variables, set on the page or on any element around, change its colours: `--yobrix-main` and `--yobrix-on-main` for the
buttons, `--yobrix-paper`, `--yobrix-sheet` and `--yobrix-soft` for the grounds, `--yobrix-ink`, `--yobrix-ink-2` and `--yobrix-ink-3` for the texts,
`--yobrix-line`, `--yobrix-line-2` and `--yobrix-round` for the edges.

## Without a page

`yobrix` alone is the engine, for a page or a server: it reads a project, makes the plan and the lists, and draws nothing. `yobrix/assistant` has
[the tools of an assistant](assistants.md): `useTool(project, catalogue, name, asked)` gives what is told and the changed project.

## What is asked of you

- YoBriX is under the [MPL 2.0](../LICENSE): your application keeps its own licence. Give `LICENSE` and `dist/THIRD-PARTY.txt`, for React, with the file.
- The catalogue comes from Rebrickable and LDraw: see [its terms](catalogue.md) before you put one on a public site, and leave the sentence of credit.
