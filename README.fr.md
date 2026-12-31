<img src="docs/images/icon.svg" width="96" height="96" alt="">

# YoBriX

**Où va chaque brique ?** Donnez à YoBriX vos sets et vos boîtes : il dit quelle pièce va dans quelle case, imprime les étiquettes, et trouve toujours la même
réponse. Dans le navigateur, sans serveur ni compte ; seul, ou dans votre application, entier ou par morceaux.

[![Contrôle](https://github.com/yobrx/yobrix/actions/workflows/check.yml/badge.svg)](https://github.com/yobrx/yobrix/actions/workflows/check.yml)

*[In English](README.md)* · [Ce qui a changé](CHANGELOG.fr.md) · [Documentation](docs/fr/README.md)

![Deux mallettes, une de plaques et tuiles et une de briques, chaque case avec son nom, et dessous les pièces d'une case](docs/fr/images/page.webp)

On a une fleur dans la main : son nom suffit pour voir sa case. Les noms des pièces sont en anglais.

![« flower » est tapé : deux cases restent éclairées, et un clic sur l'une montre ce qu'elle contient](docs/fr/images/find-a-part.gif)

- **Tous vos sets à la fois** : leurs pièces s'additionnent, avec celles de leurs figurines, et sans les sets qui restent montés.
- **Pas de liste de sets ? Vos boîtes suffisent** : il donne sa place à chaque famille, d'après ce que les sets contiennent d'habitude. Un mode pour les parents, un pour les collectionneurs.
- **Les enfants rangent tout seuls** : quelques grandes boîtes, triées par couleur, comme [un jeu](docs/fr/kids.md) avec des défis et des étoiles.
- **Il sait si une pièce rentre** : 38 785 pièces ont leur taille, et aucune n'est jamais mise là où elle n'entre pas. Les autres vont avec celles qui leur ressemblent, et c'est dit.
- **Une pièce est à un seul endroit** : avec ses versions imprimées, sauf si aucune case ne peut tout contenir.
- **Par famille, si vous voulez** : les plaques avec les plaques, une case pour chaque pièce courante, et les cloisons à enlever : voir [le tri par famille](docs/fr/families.md).
- **Des noms qui disent le contenu** : « Pentes », « Briques 1×2 ». Courts, et jamais à la place de ceux que vous avez écrits.
- **Toute une table à la fois** : une photo des pièces, et il dit lesquelles prendre pour chaque boîte, dans l'ordre qui n'ouvre chaque valisette qu'une fois. Avec [un tapis à imprimer](docs/fr/labels.md#le-tapis-de-tri), si vous voulez, où les poser.
- **Un set reconstruit** : il dit quoi prendre, boîte après boîte, chaque pièce dans sa couleur, quoi mettre à la place de celle qu'on ne trouve pas, et où est le plan de montage : voir [un set à collecter](docs/fr/page.md#un-set-à-collecter).
- **Vos règles d'abord** : telle catégorie dans telle boîte, les figurines ensemble, les plus petites pièces dans les plus petites cases.
- **Ce qui manque est dit** : combien de boîtes acheter, et quelles pièces n'ont pas de place.
- **À vous** : un projet est un fichier que vous gardez. Rien ne sort de votre ordinateur ; il ne va chercher des fichiers que si vous le dites.

Il parle anglais et français.

## Un coup d'œil

| | |
| --- | --- |
| ![Une case est prise à la souris et lâchée sur une autre : elles échangent leurs places, puis « Annuler » revient en arrière](docs/fr/images/move-by-hand.gif) **Vous avez le dernier mot** : cases et pièces se déplacent à la souris, et ce qui est rangé reste où il est : voir [la page](docs/fr/page.md) | ![Un assistant nomme une boîte et échange deux cases : la page le montre aussitôt, et « Annuler » revient en arrière](docs/fr/images/with-an-assistant.gif) **Avec un assistant** : demandez à Claude, avec vos mots, et voyez les boîtes changer : voir [avec un assistant](docs/fr/assistants.md) |
| ![Des étiquettes prêtes à découper, chacune avec le nom d'une boîte et une image de chacune de ses pièces](docs/fr/images/labels.webp) **Des étiquettes**, avec un dessin ou la vraie image de chaque pièce, pour n'importe quel côté d'une boîte : voir [étiquettes et listes](docs/fr/labels.md) | ![Le plan d'une mallette, chaque case à sa place avec sa pièce](docs/fr/images/lid.webp) **Le plan d'une boîte**, pour son dessus ou sous son couvercle, avec une couleur et un symbole pour ceux qui ne lisent pas encore |
| ![Une table de pièces s’assombrit, celles d’une boîte restent claires, et un bouton passe à la boîte suivante](docs/fr/images/tidy-a-table.gif) **Une table rangée boîte après boîte** : sur sa photo, seules les pièces d’une boîte restent claires, puis celles de la suivante ; aucune valisette ne s’ouvre deux fois : voir [la page](docs/fr/page.md#une-table-à-ranger) | ![Une photo de pièces, avec un trait de chacune à l’étiquette de sa boîte](docs/fr/images/on-a-photo.webp) **Où va tout cela, sur la photo elle-même** : donnez à Claude une photo de votre table, il y dessine la boîte de chaque pièce : voir [sur une photo](docs/fr/labels.md#sur-une-photo-de-la-table) |

<p>
<img src="docs/fr/images/phone-boxes.webp" width="220" alt="Les boîtes sur un téléphone">
<img src="docs/fr/images/phone-search.webp" width="220" alt="Une pièce est cherchée sur un téléphone : son image, et la boîte où elle va">
<img src="docs/fr/images/phone-sets.webp" width="220" alt="Les sets sur un téléphone">
<img src="docs/fr/images/phone-table.webp" width="220" alt="Une table rangée avec un téléphone : les trois pièces d’une boîte, entourées">
</p>

## Commencer

Il faut [Node](https://nodejs.org) 24 ou plus.

```bash
npm install
npm run yobrix -- catalogue
npm start
```

La page est alors à `http://localhost:4730` ; [examples/playroom.yobrix.json](examples/playroom.yobrix.json), le projet de ces images, est à y ouvrir. La même chose dans un terminal :

```bash
npm run yobrix -- plan examples/shelf.yobrix.json
npm run yobrix -- where examples/shelf.yobrix.json 3001
```

La première commande télécharge les listes de [Rebrickable](https://rebrickable.com/downloads/) et la bibliothèque de pièces de
[LDraw](https://www.ldraw.org), environ 180 Mo, et en fait un catalogue de 24 Mo. YoBriX n'apporte pas ces fichiers : ce que l'on peut en faire, c'est
à Rebrickable et à LDraw de le dire. [Le catalogue](docs/fr/catalogue.md) en dit plus.

## Avec Claude Code

Quatre skills viennent avec YoBriX : `sorting-mat` fabrique le tapis à imprimer ; `sort-bricks` trouve une pièce, ajoute des sets, nomme les boîtes et prépare les étiquettes ; `label-photo` prend une
photo de pièces sur une table, y dessine où va chacune, et prépare la table que la page, ou un téléphone, range ensuite boîte après boîte ; `embed-yobrix` en met un morceau dans une page. Il faut [Claude Code](https://code.claude.com/docs) et Node 24 ; sans Node, Claude propose de l'installer.

**Dans l'application Claude Desktop**, sans terminal : ouvrez l'onglet **Code** sur votre ordinateur, choisissez le dossier où est votre projet, ou là où il
sera, et collez ceci :

```text
Installe-moi le plugin YoBriX de https://github.com/yobrx/yobrix, en lançant :
claude plugin install yobrix --marketplace yobrx/yobrix
Si la commande claude est introuvable, prends à la place le programme dont le chemin est dans $CLAUDE_CODE_EXECPATH.
Lance ensuite node --version. Si Node manque, ou est plus vieux que le 24, demande-moi si tu dois l'installer, en disant comment ; ne le fais que si je dis oui.
À la fin, dis-moi d'ouvrir une nouvelle session pour me servir de YoBriX.
```

Claude peut demander votre accord avant de lancer la commande. Les skills sont là à la session suivante.

**Dans un terminal**, puis lancez `claude` dans ce dossier :

```bash
claude plugin install yobrix --marketplace yobrx/yobrix
```

Demandez ensuite avec vos mots :

```text
J'ai les sets 31109, 31120 et 31134, tous démontés et mélangés dans un grand bac. J'ai acheté chez Action une valisette de 18 cases
d'environ 5 x 5 x 4 cm, et j'ai quatre boîtes à chaussures de 30 x 18 x 10 cm. Aide-moi à tout ranger : où va quoi, et est-ce que ça suffit ?
```

Donnez les numéros de vos sets, ceux qui restent montés, et les mesures intérieures de vos boîtes, même à peu près : Claude demande ce qui manque. Ensuite :

- « Les enfants trient avec moi : donne aux boîtes des noms courts, une couleur et un symbole chacune. »
- « J'ai une plaque 2 x 4 dans la main, où va-t-elle ? » ou « Où sont les pièces du set 31120 ? »
- « Nous avons eu le set 10281 à Noël. Est-ce qu'il rentre encore, et quelles boîtes faudra-t-il ouvrir ? »
- « J'hésite entre une deuxième valisette comme la première et deux boîtes à chaussures de plus : qu'est-ce que chacune changerait ? »
- « Le set 31109 est remonté et reste sur l'étagère : retire ses pièces du rangement. »
- « Prépare les étiquettes à imprimer, et la liste de toutes les pièces avec leur place, pour un tableur. »

[Que demander à Claude](docs/fr/prompts.md) en donne une cinquantaine d'autres, avec une image de chaque feuille imprimée.

La première fois, il demande avant de télécharger de quoi faire [le catalogue](docs/fr/catalogue.md), environ 180 Mo. Pour imprimer, ou voir les boîtes, la
page se lance depuis une copie de ce dépôt : voir [Commencer](#commencer).

```bash
claude plugin marketplace update yobrix && claude plugin update yobrix@yobrix
claude plugin uninstall yobrix@yobrix
```

La première ligne amène une version plus récente, la seconde enlève tout ; dans l'application, demandez à Claude de les lancer. Un assistant peut aussi travailler sur la page pendant que vous la regardez, par
MCP : voir [avec un assistant](docs/fr/assistants.md).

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

## Licence

[MPL 2.0](LICENSE). Les tailles et les images viennent de la bibliothèque de pièces LDraw, dont les dessins sont sous CC BY 2.0 ou 4.0 ; les sets, les pièces et leurs
vraies images, de Rebrickable.

LEGO® est une marque du groupe LEGO, qui ne parraine, n'autorise ni n'approuve ce projet.
