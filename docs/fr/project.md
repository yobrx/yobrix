# Le fichier de projet

Un texte en JSON, dont le nom finit par `.yobrix.json`. `yobrix new` en écrit un vide, et [examples/shelf.yobrix.json](../../examples/shelf.yobrix.json) en
est un petit. Le plan n'y est pas : il est refait à chaque fois. Quand un champ est faux, rien n'est lu et sa place est dite, comme `containers[2].count`.

| Champ | Ce qu'il dit |
| --- | --- |
| `yobrix` | La version du format : 1 |
| `name` | Le nom du projet |
| `sets` | `number` (`10305` ou `10305-1`), `quantity`, `isBuilt` quand il reste monté, `withSpares` pour ranger ses pièces de rechange |
| `containers` | Voir plus bas |
| `fill` | La part d'une case que l'on peut remplir, de 0.05 à 1 |
| `grouping` | `category` garde les catégories ensemble ; `part` met chaque pièce au mieux |
| `rules` | La première passe d'abord : voir [vos règles](plan.md#vos-règles) |

## Un contenant

| Champ | Ce qu'il dit |
| --- | --- |
| `id`, `name` | Les règles le nomment par son `id` |
| `count`, `cells` | Combien il y a d'exemplaires, et combien de cases a chacun |
| `litres` | Ce que contient une case, remplie à ras bord |
| `inside` | `length`, `width` et `height` : longueur, largeur et hauteur de l'intérieur d'une case, en millimètres ; null pour un sachet |
| `aside` | Il ne sert pas pour l'instant ; `unitsAside` (`[2]`) et `cellsAside` (`["1.3"]`) le font pour une partie |
| `unitNames`, `cellNames` | Des noms, par exemplaire (`"1"`) et par case (`"1.3"`) |
