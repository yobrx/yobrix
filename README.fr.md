<img src="docs/images/icon.svg" width="96" height="96" alt="">

# YoBriX

**Où va chaque brique ?** Donnez à YoBriX vos sets et vos boîtes : il dit quelle pièce va dans quelle case, et trouve toujours la même réponse. Seul,
ou dans votre application, sans serveur et sans compte.

*[In English](README.md)* · [Ce qui a changé](CHANGELOG.fr.md) · [Documentation](docs/fr/README.md)

> **À ses débuts.** Il trie, imprime, va dans d'autres pages et travaille avec un assistant. Des boîtes nommées d'après leur contenu sont la suite.

- **Tous vos sets à la fois** : leurs pièces s'additionnent, avec celles de leurs figurines, et sans les sets qui restent montés.
- **Il sait si une pièce entre** : 38 785 pièces ont leur taille, et aucune n'est jamais mise là où elle ne rentre pas.
- **Une pièce est à un seul endroit** : avec ses versions imprimées, sauf si aucune case ne peut toutes les contenir.
- **Par famille, si vous voulez** : les plaques avec les plaques, une case pour chaque pièce courante, et les cloisons à enlever : voir [trier par famille](docs/fr/families.md).
- **Vous avez le dernier mot** : déplacez une case ou quelques pièces à la souris, annulez, refaites. Ce qui est rangé reste à sa place : voir [la page](docs/fr/page.md).
- **Vos règles d'abord** : cette catégorie dans cette boîte, les figurines ensemble, les plus petites pièces dans les plus petites cases.
- **Des étiquettes à imprimer** : pour le fond, le dessus ou n'importe quel côté d'une boîte, avec une image de chaque pièce, le plan des cases, et des listes par pièce, par set et par endroit : voir [les étiquettes et les listes](docs/fr/labels.md).
- **Avec un assistant** : demandez à Claude, avec vos mots, où va une pièce ou ce que change un nouveau set, et voyez les boîtes changer : voir [avec un assistant](docs/fr/assistants.md).
- **Dans votre site** : les boîtes, la recherche ou les étiquettes seules, par un fichier ou une balise : voir [dans une autre page](docs/fr/embedding.md).
- **Ce qui manque est dit** : combien de boîtes acheter, et quelles pièces n'ont pas de place.
- **À vous** : un projet est un fichier que vous gardez. Rien ne quitte votre ordinateur.

Il parle anglais et français.

## Commencer

Il faut [Node](https://nodejs.org) 24 ou plus.

```bash
npm install
npm run yobrix -- catalogue
npm start
```

La page est alors à `http://localhost:4730` ; [examples/shelf.yobrix.json](examples/shelf.yobrix.json) est un projet à y ouvrir. La même chose dans un terminal :

```bash
npm run yobrix -- plan examples/shelf.yobrix.json
npm run yobrix -- where examples/shelf.yobrix.json 3001
```

La première commande télécharge les listes de [Rebrickable](https://rebrickable.com/downloads/) et la bibliothèque de pièces de
[LDraw](https://www.ldraw.org), environ 180 Mo, et en fait un catalogue de 24 Mo. YoBriX n'apporte pas ces fichiers : ce que l'on peut en faire, c'est
à Rebrickable et à LDraw de le dire. [Le catalogue](docs/fr/catalogue.md) en dit plus.

## Dans votre code

Une fois construit, avec `npm run build` :

```ts
import { itemsOf, makePlan, openCatalogue, partsOfSets, placesOf, readProject } from 'yobrix';

const catalogue = await openCatalogue(async (file) => new Uint8Array(await (await fetch(`/catalogue/${file}`)).arrayBuffer()));
const project = readProject(text);
const { parts } = await partsOfSets(project.sets, catalogue);
const plan = makePlan(itemsOf(parts, project.grouping), project);
placesOf(plan).get('3001'); // les cases de la brique 2 x 4
```

Il tourne dans une page comme dans Node, et n'amène aucun autre paquet. Pour montrer quelque chose, `yobrix/parts` a [les morceaux](docs/fr/embedding.md).

## La suite

Des boîtes nommées d'après leur contenu.

## Licence

[MPL 2.0](LICENSE). Les tailles et les images viennent de la bibliothèque de pièces LDraw, dont les dessins sont sous CC BY 2.0 ou 4.0 ; les sets et les pièces, de
Rebrickable.

LEGO® est une marque du groupe LEGO, qui ne parraine, n'autorise ni n'approuve ce projet.
