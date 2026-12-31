# Architecture

Chaque couche ne connaît que celles que nomme le tableau. `tests/architecture.test.ts` le vérifie.

| Dossier | Contient | Connaît |
| --- | --- | --- |
| `src/model` | le plan, les règles, le catalogue, le projet. Pur : ni page, ni disque, ni réseau, ni texte | lui-même |
| `src/lang` | les textes, un fichier par langue | lui-même |
| `src/i18n` | dit une clé dans une langue | `lang` |
| `src/told` | dit un plan, une règle ou une boîte avec des mots | `model`, `i18n` |
| `src/assistant` | les outils d'un assistant : ce que chacun prend, et fait d'un projet | `model`, `told`, `i18n` |
| `src/computer` | ce qui demande un ordinateur : les fichiers, les téléchargements, la ligne de commande, les serveurs de la page et d'un assistant | `model`, `told`, `assistant`, `i18n`, `lang`, Node |
| `src/browser` | ce qui demande un navigateur : le projet en fichier, ou partagé avec d'autres programmes ; ce qui se garde entre deux visites | `model` |
| `src/controller` | ce que fait la page : l'historique, la recherche, ce que l'on glisse, les menus, les touches | `browser`, `model`, `told`, `i18n`, React |
| `src/view` | ce que montre la page, et rien d'autre | `controller`, `model`, `told`, `i18n`, React |
| `src/parts` | les morceaux pour d'autres pages, et leurs balises | `view`, `controller`, `browser`, `model`, `i18n`, React |
| `src/app` | assemble la page | `view`, `controller`, `browser`, `model`, `i18n`, React |

`src/model/index.ts` est ce que prend une autre application : il ne demande aucun paquet, React ne sert qu'à la page. `src/controller/zones.ts` dit quelles zones se
montrent : un morceau est la page avec quelques-unes seulement, jamais une copie.

## Dans le modèle

| Dossier | Contient |
| --- | --- |
| `src/model/colours` | pour les enfants : les couleurs dans les boîtes, `boxes.ts`, et le jeu, `play.ts` |
| `src/model/containers` | les boîtes, leurs exemplaires et leurs cases, les cloisons qui s'enlèvent, les boîtes rangées dans d'autres |
| `src/model/families` | le tri par famille : `place.ts` mène, `common.ts` donne les cases, `loads.ts` découpe une famille en boîtes |
| `src/model/parts` | les sets d'une personne, additionnés en pièces |
| `src/model/picking` | ce qu'il faut pour un modèle, `needs.ts`, ce qui peut remplacer une pièce, `instead.ts`, et si deux couleurs se ressemblent, `shades.ts` |
| `src/model/plan` | le plan : `plan.ts` mène, `spread.ts` remplit les cases, `lots.ts` garde une pièce avec ses versions, `held.ts` ce qui ne bouge plus |
| `src/model/table` | les pièces posées sur une table, sur sa photo, et celles qui sont rangées |
| `src/model/rules` | ce qui va où, comme une personne le dit |
| `src/model/project` | le fichier, lu champ par champ ; `changes.ts` et `moves.ts` donnent le projet d'après, et ne touchent jamais à celui d'avant |
| `src/model/catalogue` | comment le catalogue se fabrique, et comment il se lit |
| `src/model/ldraw` | la taille d'une pièce et son image, d'après son dessin |
| `src/model/print` | les étiquettes et les listes : `contents.ts` dit ce que contient chaque case, `labels.ts` mène, `pack.ts` remplit les feuilles, `fit.ts` dit la taille des choses, `decision-tree.ts` pose les questions de l'arbre, `tree-pages.ts` les répartit sur les feuilles |

## D'un set à une case

1. `openCatalogue` lit le catalogue, et `readProject` le projet.
2. `partsOfSets` additionne les pièces des sets.
3. `itemsOf` les met par catégorie, ou une par une.
4. `makePlan` donne sa case à chacune, et `placesOf` retrouve une pièce.

Dans la page, `src/controller/work.ts` le refait à chaque changement, et `src/controller/desk.ts` donne le tout à ce qui se dessine.
