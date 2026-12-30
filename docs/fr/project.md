# Le fichier de projet

Un texte en JSON, dont le nom finit par `.yobrix.json`. `yobrix new` en écrit un vide, et [examples/shelf.yobrix.json](../../examples/shelf.yobrix.json) en
est un petit. Le plan n'y est pas, sauf les cases de `held` : il est refait à chaque fois. Quand un champ est faux, rien n'est lu et sa place est dite, comme `containers[2].count`.

| Champ | Ce qu'il dit |
| --- | --- |
| `yobrix` | La version du format : 1 |
| `name` | Le nom du projet |
| `mode` | Pour qui il est, `kids`, `parents` ou `collector` : ce que montre [la page](page.md#pour-les-enfants-les-parents-ou-les-collectionneurs). Absent, tout est montré. Le plan n'en dépend pas |
| `colourBoxes` | Pour [les enfants](kids.md), les couleurs qui restent dans leur boîte : `{ "red": { "container": "crate", "unit": 1 } }` |
| `play` | Le jeu : `stars`, de 0 à 3 pour chaque couleur, et `cups`, combien de fois tout a été rangé |
| `sets` | `number` (`10305` ou `10305-1`), `quantity`, `isBuilt` quand il reste monté, `withSpares` pour ranger ses pièces de rechange |
| `withUsual` | Il y a d'autres pièces que celles des sets : [les pièces habituelles](plan.md#les-pièces-habituelles) comptent aussi |
| `containers` | Voir plus bas |
| `fill` | La part d'une case que l'on peut remplir, de 0.05 à 1 |
| `grouping` | `category` garde les catégories ensemble ; `part` met chaque pièce au mieux |
| `families` | Trie par famille ; absent, non : voir [trier par famille](families.md) |
| `rules` | La première passe d'abord : voir [vos règles](plan.md#vos-règles) |
| `labels` | Ce qui a été choisi pour les étiquettes : voir plus bas |
| `held` | Les cases qui ne bougent plus : voir plus bas |

## Un contenant

| Champ | Ce qu'il dit |
| --- | --- |
| `id`, `name` | Les règles le nomment par son `id` |
| `count`, `cells` | Combien il y a d'exemplaires, et combien de cases a chacun |
| `litres` | Ce que contient une case, remplie à ras bord |
| `inside` | `length`, `width` et `height` : longueur, largeur et hauteur de l'intérieur d'une case, en millimètres ; null pour un sachet |
| `aside` | Il ne sert pas pour l'instant ; `unitsAside` (`[2]`) et `cellsAside` (`["1.3"]`) le font pour une partie |
| `unitNames`, `cellNames` | Des noms, par exemplaire (`"1"`) et par case (`"1.3"`) |
| `autoNames` | Ceux de ces noms qui ont été donnés d'après le contenu, sans leur code. Un nom que vous changez est à vous, et reste |
| `unitCodes`, `cellCodes` | Ce qui s'écrit en grand sur une étiquette, quand ce n'est pas le nom : `"A"`, `"A3"` |
| `removable`, `walls`, `joined` | Les cloisons qui s'enlèvent : voir [les cloisons](families.md#les-cloisons-qui-senlèvent) |
| `packedIn` | Les exemplaires portés dans une autre boîte, `{ "1": { "container": "crate", "unit": 1 } }` : ils y prennent la place des pièces |
| `top` | `length` et `width` : longueur et largeur d'un exemplaire vu de dessus, à l'extérieur, et `height`, sa hauteur, dont seules les étiquettes des côtés ont besoin |
| `marks` | Par exemplaire, `colour` (couleur), `symbol` (symbole), `shade` (nuance, de 1 à 8) et `isPale` (fond clair) : ce qui distingue une boîte au premier coup d'œil |
| `layout` | Où sont les cases, rangée par rangée, un point pour un trou : `6 / 6 / 2 . . 2` |

## Ce qui est choisi pour les étiquettes

Tout peut être absent ; [les étiquettes et les listes](labels.md) disent ce que fait chacun.

| Champ | Ce qu'il dit |
| --- | --- |
| `faces` | Par contenant, ce qui va sur chaque face : `{ "case": { "top": "both", "wallFront": "title" } }`, avec `title` (nom), `pieces` ou `both` (les deux) |
| `paper`, `margin` | `A4` ou `A3`, et la marge des feuilles en millimètres |
| `play` | Ce qui reste autour d'une étiquette qui glisse à l'intérieur, en millimètres |
| `withBadge`, `withName`, `withNumbers`, `withQuantities` | Ce qu'on y met : pastille, nom, numéros, quantités |
| `withVariants`, `withBuilt`, `withEmpty` | Une image par version, les pièces des sets qui restent montés, les cases vides |
| `withPhotos` | Les vraies images des pièces, celles qui sont sur l'ordinateur, à la place des dessins |
| `withBoxes` | Les boîtes portées dans celle-ci, par leurs codes : voir `packedIn` |
| `withPlan`, `onePerPage` | Le plan de la boîte sur son dessus, et chaque étiquette seule sur une page à sa taille |

## Une case qui reste

| Champ | Ce qu'il dit |
| --- | --- |
| `container`, `unit`, `cell` | De quelle case il s'agit ; la première, pour des cases réunies |
| `span` | Combien de cases n'en font qu'une à cet endroit |
| `parts` | Combien de chaque pièce, par numéro : `{ "3001": 12 }` |
| `isDone` | Elle est rangée pour de bon : refaire le plan ne la bouge pas |
