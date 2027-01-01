# La page

`npm start` la construit et la sert à `http://localhost:4730`, pour cet ordinateur seulement, avec le catalogue de `data/catalogue`. Une fois construit,
`dist/app` se pose sur n'importe quel site : sans catalogue à côté, dans `catalogue/`, la page demande les fichiers et les garde dans le navigateur.

En haut les menus et les outils, au milieu vos boîtes avec leurs cases, en bas les panneaux.

![La page en sombre](images/dark.webp)

## Pour les enfants, les parents ou les collectionneurs

Un nouveau projet demande pour qui vous rangez, et le menu **Affichage** le change à tout moment. Rien n'est perdu : ce qui n'est pas en vue est seulement caché, et le plan des pièces ne bouge pas.

| Mode | Ce que montre la page |
| --- | --- |
| **Pour les enfants** | Une seule chose à faire, en grand, puis les boîtes avec leurs couleurs : voir [pour les enfants](kids.md) |
| **Pour les parents** | D'abord la recherche, puis les boîtes, les sets et les étiquettes. **Pièces** et **Règles** sont cachés, et ce qui change rarement est sous **Plus de réglages** |
| **Pour les collectionneurs** | Tout. C'est aussi ce que montre un projet qui n'en dit rien |

Pour les parents, des boîtes suffisent pour commencer : voir [les pièces habituelles](plan.md#les-pièces-habituelles).

## Ce qui se fait à la souris

| Geste | Ce qu'il fait |
| --- | --- |
| Cliquer sur une case | Montre ce qu'elle contient, en bas |
| Cliquer sur le nom d'une boîte | Montre son nom, sa couleur, son symbole et sa taille |
| Glisser une case sur une autre | Les deux échangent tout ce qu'elles contiennent, avec leurs noms |
| Glisser une ligne du panneau **Case** sur une case | Seules ces pièces y vont |

Sans souris, les listes **Déplacer vers…** et **Échanger avec…** du panneau font la même chose. Une pièce ne va jamais là où elle n'entre pas : la page
le dit, et rien ne bouge. Quand il n'y a pas de place pour tout, le reste ne bouge pas, et la page dit combien.

## Le plan qui reste

Dès que vous dites qu'une case est rangée, ou que vous déplacez quelque chose, le plan ne bouge plus : un nouveau set ne cherche une place que pour ses
propres pièces. **Refaire le plan** recommence avec tout le reste ; ce qui est rangé reste, et ce que vous avez déplacé est retenu comme une règle.

## Des noms d'après le contenu

**Nommer les boîtes d’après leur contenu**, dans le menu **Boîtes** et dans le panneau **Bilan**, donne un nom court à chaque boîte et à chaque case :
« Pentes », « Briques 1×2 », « Tuile 1×4 ». Un nom que vous avez écrit n'est jamais remplacé. Un nom donné ainsi est mis à jour quand vous le redemandez, tant que
vous ne l'avez pas changé. Les codes restent les mêmes, aucune pièce ne bouge, et **Annuler** reprend les noms.

## Les panneaux

| Panneau | À quoi il sert |
| --- | --- |
| **Bilan** | Combien de pièces, ce qui manque, où vous en êtes |
| **Case** | Ce que contient une case, son nom, et si elle est rangée |
| **Boîte** | Une boîte, puis la taille et le nombre de toutes celles de sa sorte |
| **Sets** | Ajoutés par numéro, plusieurs à la fois, ou par nom ; ceux qui restent montés ne sont pas rangés |
| **Pièces** | Chaque pièce et ses endroits ; pour en chercher une, voir [où va cette pièce ?](#où-va-cette-pièce-) |
| **Règles** | Le tri par famille, le remplissage d'une case, et ce qui va où |
| **Étiquettes** | Ce qui s'imprime, et sur quelles faces des boîtes : voir [les étiquettes et les listes](labels.md) |
| **Assistant** | Comment Claude, ou un autre, travaille sur le même projet : voir [avec un assistant](assistants.md) |

## Où va cette pièce ?

Tapez un numéro ou un nom en haut. Ce qui est trouvé prend toute la page : l'image de chaque pièce, la boîte où elle va, en grand, avec sa sorte (« Boîte 2 L », « Sachet 3 L ») et celle qui la contient, et combien
vous en avez. L'endroit qui a le plus de pièces de ce qui est trouvé vient en premier. Appuyez sur un endroit pour voir tout ce qu'il contient. Sur un téléphone, les menus
s'effacent jusqu'à ce que vous fermiez la recherche.

Les images sont les photos que vous avez récupérées sur Rebrickable, quand `yobrix page` sert la page et qu'elles sont sur cet ordinateur, sinon les dessins de LDraw.

Les noms du catalogue sont en anglais, et pas toujours ceux qu'on attend : une manette est un « Control Unit ». La recherche connaît aussi les mots courants,
« manette », « roue » ou « plaque 2x4 », au singulier ou au pluriel, avec ou sans accents. Ils sont dans `src/lang/search`, une ligne chacun.

## Une table à ranger

Des pièces sont étalées sur une table : **Ranger une table**, en haut et dans le menu **Boîtes**, dit lesquelles prendre pour chaque boîte. La photo s'assombrit, les pièces
d'une même boîte restent claires et entourées, et **Rangé, suivant** passe à la boîte suivante : les valisettes d'abord, puis ce qui est dans une grande boîte, puis les autres.
Ce qui est rangé disparaît de la photo, et la table apparaît à sa place : elle est redessinée d'après ce qui entoure chaque pièce, sur votre ordinateur.

![Les pièces d'une boîte sont claires, puis celles de la suivante](images/tidy-a-table.gif)

1. Prenez la table en photo, de dessus, et ouvrez-la avec **Ouvrir une photo ou une table**.
2. Touchez une pièce sur la photo, puis dites laquelle c'est, par son nom ou son numéro. Sa boîte est dite avant que vous choisissiez.
3. **Ranger ces pièces** commence par la première boîte.

**Rien n'est oublié** : tant que des pièces d'une boîte n'ont pas été vues à l'écran, le bouton dit combien et les montre d'abord. Sous chaque pièce, il y a son numéro du
catalogue. Un doute ? **De côté** la laisse sur la table ; ce qui attend revient sous les boutons, et à la fin, avec la boîte où cela va.
Le haut de la page dit combien de pièces il reste à ranger.

**Ce qui n'est pas reconnu quitte la table en premier** : les pièces que personne n'a nommées, et celles qui n'ont pas de boîte, sont montrées avant toutes les autres. Mettez-les dans un tas à part, puis
appuyez sur **Mises de côté, suivant**. La fin dit combien il y en a : bien écartées, en photo de près, à l'endroit puis à l'envers, elles se reconnaissent mieux.

Pour une photo plus facile à lire, pour vous et pour Claude, posez les pièces sur [le tapis de tri](labels.md#le-tapis-de-tri).

Claude peut faire la deuxième étape : donnez-lui la photo, avec le skill `label-photo`, et ouvrez le fichier qu'il prépare. La page ne reconnaît pas les pièces toute seule.
**Corriger les pièces** montre tous les cercles : touchez-en un pour dire que c'est une autre pièce, pour l'agrandir ou pour l'enlever.

Une pièce qu'aucun de vos sets ne contient va avec celles qui lui ressemblent, avec un « ? » à côté. Si vous déplacez une famille, la table suit. Le navigateur garde la photo
et l'endroit où vous en êtes, et rien ne sort de votre ordinateur ; ce n'est pas dans le fichier du projet. Dessinée à nouveau, la photo ne dit plus où elle a été prise.

## Un set à collecter

Pour reconstruire un set, ses pièces sont dans dix boîtes. **Collecter un set**, en haut, dans le menu **Boîtes** et sur chaque ligne du panneau **Sets**, dit quoi prendre,
une boîte par écran : d'abord les valisettes, ouvertes une seule fois, puis ce qui est gardé dans une grande boîte, puis les autres.

<img src="images/phone-collect.webp" width="260" alt="Une boîte sur un téléphone : son étiquette en grand, puis les pièces à y prendre, l'une est cochée, une autre est remplacée">

- **Touchez une pièce quand vous l'avez.** Son image est dans sa couleur : la photo quand elle est sur cet ordinateur, sinon le dessin, peint.
- **Pas trouvée ?** La page propose ce qui peut la remplacer parmi vos pièces en vrac, une fois le set servi : la même forme dans une autre version, plusieurs petites pour
  une grande, la même pièce dans les couleurs les plus proches. Choisissez-en une, ou continuez : la fin dit ce qui manque encore.
- **Plan de montage** ouvre la notice officielle, sur le site du fabricant. Tous les vieux sets n'y sont pas.
- **Un autre modèle** : exportez ses pièces depuis Rebrickable, au format « Rebrickable CSV », et ouvrez la liste. YoBriX n'a pas le plan de montage de ces modèles.

Les places sont celles du plan : une pièce pas encore rangée est toujours là où vous l'avez laissée. Un remplacement peut tenir moins bien, et la même pièce peut être
proposée pour deux autres. Le navigateur garde ce qui est coché, set par set, et l'imprimante sort toutes les boîtes d'un coup.

## Les touches

| Touches | Ce qu'elles font |
| --- | --- |
| `Ctrl+Z`, `Ctrl+Shift+Z` | Annuler, refaire |
| `Ctrl+S`, `Ctrl+Shift+S` | Enregistrer, enregistrer sous un autre nom |
| `Ctrl+O` | Ouvrir un projet |
| `Ctrl+P` | Voir les étiquettes, puis les imprimer ; `Échap` revient |
| `/` | Chercher une pièce |
| `→`, `←` | Pendant qu'on range une table ou qu'on collecte un set : la boîte suivante, ou retour ; `Échap` revient aux boîtes |

Sur un Mac, c'est `⌘` à la place de `Ctrl`.

## Où est votre travail

Dans un fichier, quand vous enregistrez ; à chaque changement, quand la page a été lancée avec un fichier, par `yobrix page my-bricks.yobrix.json`. En attendant, le navigateur garde ce que vous faites à chaque changement : fermer la page ne perd rien. Un
navigateur peut oublier : c'est le fichier qui compte. Safari et Firefox ne savent pas réécrire le même fichier, et en téléchargent un autre à chaque fois.
