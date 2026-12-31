# Dans une autre page

Chaque morceau de YoBriX se montre dans n'importe quelle page, seul ou avec d'autres, par un seul fichier JavaScript et rien à ajouter : ni framework, ni
feuille de style, ni serveur. `npm run build` le fabrique, `dist/yobrix.js`, 155 Ko compressé. `npm run demo` montre [examples/parts.html](../../examples/parts.html) à `http://localhost:4732`.

| Classe | Balise | Ce qu'elle montre |
| --- | --- | --- |
| `Sorter` | `<yobrix-sorter>` | Tout : les menus, les boîtes et les panneaux |
| `Boxes` | `<yobrix-boxes>` | Les boîtes, et ce que contient la case que l'on regarde |
| `Finder` | `<yobrix-finder>` | Où va cette pièce ? |
| `Sets` | `<yobrix-sets>` | Les sets, à ajouter et à changer |
| `Rules` | `<yobrix-rules>` | Les règles, et le tri par famille |
| `Labels` | `<yobrix-labels>` | Ce qu'il y a sur les étiquettes, les listes, et le chemin vers l'imprimante |

Ils sont tous dans un seul fichier, parce que presque tout ce qu'il contient leur est commun.

## Par un script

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

| Option | Ce qu'elle dit |
| --- | --- |
| `catalogue` | L'adresse du dossier fait par `yobrix catalogue`, ou ce qu'a donné `openCatalogue` |
| `project` | Un [projet](project.md), ou le texte de son fichier ; un vide sans elle |
| `lang` | `en` ou `fr` ; sans elle, celle de la page |
| `theme` | `light` (clair), `dark` (sombre) ou `asComputer` (comme l'ordinateur) ; `light` sans elle |
| `fetch` | Remplace celui du navigateur pour le catalogue, pour ajouter des en-têtes |
| `onChange(project)` | La personne a changé quelque chose : gardez-le, YoBriX ne le fait pas |
| `onLook(place)` | La personne regarde une case : `{ container, unit, cell }`, ou null |
| `onError(error)` | Le catalogue ne peut pas être lu |

| Méthode | Ce qu'elle fait |
| --- | --- |
| `value` | Lit ou donne le projet. Le donner n'appelle pas `onChange` |
| `ready` | Une promesse : le morceau est dessiné, et peut être piloté |
| `look(place)`, `search(words)` | Montre une case ; demande où est une pièce |
| `undo()`, `redo()` | Comme dans les menus |
| `theme` | Le lit ou le change |
| `destroy()` | Retire le morceau de la page |

Plusieurs morceaux partagent un projet quand chacun donne sa `value` aux autres dans `onChange`. Le catalogue d'une adresse n'est lu qu'une fois.

## Par une balise

```html
<script type="module" src="/yobrix.js"></script>
<yobrix-finder project="/mine.yobrix.json" catalogue="/catalogue/" lang="fr" theme="asComputer"></yobrix-finder>
```

Elle dit les mêmes choses à la page par des événements : `yobrix:ready`, `yobrix:change` (`event.detail.value`), `yobrix:look` (`event.detail.place`) et `yobrix:error`.
Le morceau lui-même est sa propriété `yobrix`. Avec un `name`, c'est un champ du formulaire autour, qui envoie le projet une fois changé.

## Dans React et les autres

Un morceau est fait quand l'élément est là, et détruit quand il s'en va :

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

## Son apparence

Les styles de la page n'atteignent pas un morceau, ni l'inverse. Il prend la hauteur de l'élément autour, ou celle de son contenu quand celui-ci n'en a pas, et
s'arrange d'après sa propre largeur. Ces variables, posées sur la page ou sur un élément autour, changent ses couleurs : `--yobrix-main` et `--yobrix-on-main` pour
les boutons, `--yobrix-paper`, `--yobrix-sheet` et `--yobrix-soft` pour les fonds, `--yobrix-ink`, `--yobrix-ink-2` et `--yobrix-ink-3` pour les textes,
`--yobrix-line`, `--yobrix-line-2` et `--yobrix-round` pour les bords.

## Sans page

`yobrix` seul est le moteur, pour une page ou un serveur : il lit un projet, fait le plan et les listes, et ne dessine rien. `yobrix/assistant` a
[les outils d'un assistant](assistants.md) : `useTool(project, catalogue, name, asked)` donne ce qui est dit et le projet changé.

## Ce qui vous est demandé

- YoBriX est sous [MPL 2.0](../../LICENSE) : votre application garde sa licence. Donnez `LICENSE` et `dist/THIRD-PARTY.txt`, pour React, avec le fichier.
- Le catalogue vient de Rebrickable et de LDraw : voyez [ses conditions](catalogue.md) avant d'en mettre un sur un site public, et laissez la phrase de crédit.
