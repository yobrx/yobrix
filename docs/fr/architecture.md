# Architecture

Chaque couche ne connaît que celles que nomme le tableau. `tests/architecture.test.ts` le vérifie.

| Dossier | Contient | Connaît |
| --- | --- | --- |
| `src/model` | le plan, les règles, le catalogue, le projet. Pur : ni page, ni disque, ni réseau, ni texte | lui-même |
| `src/lang` | les textes, un fichier par langue | lui-même |
| `src/i18n` | dit une clé dans une langue | `lang` |
| `src/computer` | ce qui demande un ordinateur : les fichiers, les téléchargements, la ligne de commande | `model`, `i18n`, `lang`, Node |

`src/model/index.ts` est ce que prend une autre application. La page, quand elle viendra, aura ses propres couches : `controller`, `view` et `browser`.

## Dans le modèle

| Dossier | Contient |
| --- | --- |
| `src/model/containers` | les boîtes, leurs exemplaires et leurs cases, les cloisons qui s'enlèvent, les boîtes rangées dans d'autres |
| `src/model/families` | le tri par famille : `place.ts` mène, `common.ts` donne les cases, `loads.ts` découpe une famille en boîtes |
| `src/model/parts` | les sets d'une personne, additionnés en pièces |
| `src/model/plan` | le plan : `plan.ts` mène, `spread.ts` remplit les cases, `lots.ts` garde une pièce avec ses versions |
| `src/model/rules` | ce qui va où, comme une personne le dit |
| `src/model/project` | le fichier, lu champ par champ |
| `src/model/catalogue` | comment le catalogue se fabrique, et comment il se lit |
| `src/model/ldraw` | la taille d'une pièce, d'après son dessin |

## D'un set à une case

1. `openCatalogue` lit le catalogue, et `readProject` le projet.
2. `partsOfSets` additionne les pièces des sets.
3. `itemsOf` les met par catégorie, ou une par une.
4. `makePlan` donne sa case à chacune, et `placesOf` retrouve une pièce.
