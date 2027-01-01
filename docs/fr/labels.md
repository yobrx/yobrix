# Les étiquettes et les listes

Tout s'imprime depuis le panneau **Étiquettes**, ou depuis le menu **Fichier**. On voit d'abord les feuilles comme elles seront, à leur vraie taille.

## Les étiquettes

Sans aucun choix, chaque case qui n'est pas vide en a une, à la taille de son fond : son code, son nom, et une image de chaque pièce avec son numéro. Le
panneau règle ensuite ce qu'on y met, et sur quelles faces elles vont.

| Face | Une pour | Ce qu'il faut savoir |
| --- | --- | --- |
| Dessus, dessous, sous le couvercle | chaque boîte | sa longueur et sa largeur, dehors |
| Devant, arrière, côté gauche, côté droit | chaque boîte | sa hauteur, dehors, aussi |
| Fond | chaque case | rien ; l'intérieur donne sa taille, sinon une feuille A4 est prise |
| Parois | chaque case | l'intérieur de la case |

Sur chaque face va le nom, les pièces, ou les deux. L'extérieur d'une boîte se règle dans le panneau **Boîte**. Ce qui glisse à l'intérieur est un peu
plus petit, du jeu que l'on règle. Sous une étiquette qui ne va pas au fond, une ligne dit où elle va, en dehors de ce qui se découpe.

- **Aucune pièce n'est oubliée.** Celles sans taille connue, et celles des sets qui restent montés, sont sur l'étiquette de la case où elles iront :
  celle de leurs versions, sinon celle qu'une règle leur donne, sinon celle qui a le plus de leur catégorie, sinon de leur famille.
- **Une pièce et ses versions ont une seule image**, sous le numéro sans impression ; on peut en demander une pour chacune.
- **Toutes tiennent** : les images sont aussi grandes que l'étiquette le permet. Quand même les plus petites n'ont pas la place, les numéros partent en premier, et la page le dit.

## Le plan d'une boîte

Sur le dessus d'une boîte à cases, et sous son couvercle, chaque case est dessinée à sa place, une fois que l'on a dit où sont les cases. En A4, un plan
trop grand s'imprime en deux moitiés, à poser côte à côte ; en A3, la plupart tiennent en une fois.

![Le plan d'une mallette, chaque case à sa place](images/lid.webp)

## Une boîte qui en contient d'autres

Dans le panneau **Boîte**, `Rangée dans` dit dans quelle boîte plus grande celle-ci est gardée. Les étiquettes de la plus grande le disent alors, avec le
code et la couleur de chaque boîte à l'intérieur, même quand elle ne contient aucune pièce en vrac.

## Les autres feuilles

| Feuille | À quoi elle sert |
| --- | --- |
| Une petite étiquette par boîte | Reconnaître les boîtes tout de suite : toutes sur une feuille ou deux, avec la lettre seule pour une valisette. Celles de ses cases y sont si vous le cochez |
| Toutes les pièces, par numéro | À trouver où va une pièce |
| Toutes les pièces, set par set | À démonter un set, ou à le reconstruire |
| Toutes les pièces, endroit par endroit | À savoir ce que contient une boîte |
| Toutes les pièces, en images | À ranger, la feuille en main, avant de coller les étiquettes |
| Arbre de décision | Une pièce en main, et vous ne savez pas où elle va : répondez aux questions, sur sa forme puis sa taille, jusqu'à la boîte. Les onglets au bord droit disent quelles familles sont sur chaque feuille |

`12` est ce qu'il y a à ranger maintenant. `12 / 30`, c'est maintenant, puis une fois démontés aussi les sets qui restent montés.

![Toutes les pièces, endroit par endroit](images/list.webp)

## Quelques pièces, en une image

Quelques pièces en main, dont vous connaissez les numéros : un script dessine où elles vont, chaque pièce avec sa taille, puis l'étiquette de sa boîte.
Après `:`, une note à vous, comme sa couleur. Il lui faut Chrome ; il prend les photos que vous avez déjà, et ne télécharge rien.

```bash
node scripts/show-parts.ts mes-boites.yobrix.json ou.png 3001 2357:rouge --lang fr
```

![Quatre pièces, chacune avec sa taille et une flèche vers l'étiquette de sa boîte](images/where-they-go.webp)

## Sur une photo de la table

Posez des pièces sur une table, prenez une photo, et donnez-la à Claude : le skill `label-photo` trace un trait de chaque pièce à l'étiquette de sa boîte.
Claude dit quelle pièce est laquelle, et peut se tromper ; les boîtes viennent de votre projet. Le même script prend les numéros et les points dans un
fichier, que ses premières lignes décrivent :

```bash
node scripts/label-photo.ts mes-boites.yobrix.json table.jpg ou.webp groupes.json --lang fr
```

![Une photo de pièces, avec un trait de chacune à l'étiquette de sa boîte](images/on-a-photo.webp)

**Pour ranger avec moins d'allers-retours**, demandez à Claude la table à ouvrir dans [la page](page.md#une-table-à-ranger), ou, pour un téléphone, une page à part. La photo s'assombrit, et seules les pièces d'une même boîte
restent claires et entourées ; **Rangé, suivant** passe à la boîte suivante, valisette après valisette. Elle retient où vous en étiez, sur l'appareil
utilisé. La première ligne fait la table pour la page, où une pièce peut être corrigée ; la seconde fait une page en un seul fichier, qui ne demande rien
à personne et peut s'envoyer sur un téléphone :

```bash
node scripts/tidy-photo.ts mes-boites.yobrix.json table.jpg table.json groupes.json --lang fr
node scripts/tidy-photo.ts mes-boites.yobrix.json table.jpg ranger.html groupes.json --lang fr
```

**Pour vérifier les noms avant de s'y fier**, ceci montre chaque pièce en grand, telle qu'elle est sur la photo, à côté du dessin de la pièce annoncée. Une poignée prise pour la pièce voisine s'y voit :

```bash
node scripts/read-again.ts table.jpg relire.png groupes.json
```

La photo est dans tous ces fichiers : à qui vous en donnez un, vous montrez votre table. Où et quand elle a été prise n'y est pas.

## Le tapis de tri

Un tapis quadrillé, où poser les pièces avant la photo : douze feuilles A4 à imprimer en couleur et à scotcher, 77 cm de côté. La première feuille dit comment faire, avec
une règle pour vérifier la taille. Il faut Chrome :

```bash
node scripts/sorting-mat.ts tapis.pdf --lang fr
```

![Une feuille du tapis : des rainures en biais, des carreaux d'un tenon, des zones avec un nom, et un repère noir](images/sorting-mat.webp)

- Un petit carreau est un tenon, 8 mm : la taille d'une pièce se lit sur la photo.
- Chaque grande zone a un nom, de G1 à T12, écrit deux fois : « la rouge, en L4 ». Une petite table prend les feuilles 1, 2, 4 et 5.
- Les rainures en biais font voir les pièces transparentes, et le mauve les blanches.
- Le repère noir de chaque feuille, du dictionnaire ArUco 4X4_50, permet à un programme de redresser une photo prise de côté. YoBriX ne le fait pas encore.

## À l'imprimante

Demandez une échelle de 100 %, et pas de marges : chaque feuille dit sa propre taille. Chrome et Edge impriment chaque feuille à sa taille, les grandes
aussi ; d'autres navigateurs peuvent tout mettre sur le même papier. Pour garder un fichier, choisissez PDF comme imprimante.

## Les images

Elles sont dessinées sur votre ordinateur par `yobrix catalogue`, en gris, d'après les dessins de [LDraw](https://www.ldraw.org). Une pièce sans dessin,
souvent un animal ou des cheveux, a son nom à la place.

**Vraies images des pièces**, dans le panneau, montre celles de [Rebrickable](https://rebrickable.com) à la place, sur les listes aussi : en gris, blanc ou
noir quand vous avez la pièce ainsi, sinon dans une couleur que vous avez. La page dit combien ne sont pas sur votre ordinateur, et propose de les récupérer :
rien n'est demandé à Rebrickable avant que vous appuyiez. Il y voit les numéros des pièces, et rien de vous. Les images restent dans `data/photos` ; lisez
[ses conditions](https://rebrickable.com/terms/) avant de les donner à d'autres. Si cela s'arrête en route, redemandez : seules celles qui manquent le sont.

C'est pour la page que servent `yobrix page` ou `npm start`, avec un catalogue fait par la version 0.9 ou une plus récente.
