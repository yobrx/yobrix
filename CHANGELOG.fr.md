# Ce qui a changé

Chaque version, la dernière en premier, avec les mots de ceux qui s'en servent. *[In English](CHANGELOG.md)*

## 0.19.0, 2027-01-01

- **Ce qui n'est pas reconnu quitte la table en premier** : sur une table à ranger, les pièces que personne n'a su nommer viennent avant toutes les boîtes. Elles vont dans un tas à part, et la fin dit de les prendre en photo de près.
- **Moins de pièces mal nommées sur une photo** : Claude relit maintenant chaque pièce en grand, sur la photo telle qu'elle est, à côté du dessin de la pièce qu'il a nommée. Une poignée est moins facilement prise pour la pièce voisine. Le script est `read-again.ts`.
- **Pour les pages qui montrent un morceau de YoBriX** : le fichier `yobrix.js` pèse maintenant 158 Ko compressé, 1 de plus qu'avant.

## 0.18.0, 2026-12-31

- **Un set collecté boîte après boîte** : pour reconstruire un set, **Collecter un set** dit quoi prendre dans chaque boîte, chaque valisette ouverte une seule fois. Touchez une pièce quand vous l'avez ; la page retient où vous en êtes, set par set. Cela marche sur un téléphone, et s'imprime.
- **Chaque pièce dans sa couleur** : sa photo quand elle est sur cet ordinateur, sinon son dessin, peint de la bonne couleur. Avant, l'image pouvait en montrer une autre.
- **Une pièce introuvable ?** La page propose ce qui peut la remplacer : une autre version, plusieurs petites, ou la même dans une couleur proche, parmi les pièces que le set laisse. La fin dit ce qui manque encore.
- **Le plan de montage** : un bouton ouvre la notice officielle du set.
- **D'autres modèles aussi** : ouvrez la liste de pièces qu'exporte Rebrickable.
- **Claude le sait aussi** : demandez-lui quoi prendre pour construire un set ; l'outil est `collect_set`.
- **Plus de remplacements avec un nouveau catalogue** : `yobrix catalogue` garde maintenant aussi quelles pièces peuvent en remplacer une autre. Celui que vous avez marche toujours.
- **Pour les pages qui montrent un morceau de YoBriX** : le fichier `yobrix.js` pèse maintenant 157 Ko compressé, 2 de plus qu'avant.

## 0.17.0, 2026-12-31

- **Une table rangée boîte après boîte** : sur une photo des pièces, seules celles d'une boîte restent claires, et un bouton passe à la suivante, valisette après valisette. Dites quelle pièce est laquelle en la touchant, ou ouvrez la table que Claude a préparée ; ce qui est faux s'y corrige. Ce qui est rangé disparaît de la photo. Cela marche sur un téléphone, et retient où vous en êtes.
- **Rien n'est oublié sur la table** : le bouton qui passe à la boîte suivante montre d'abord les pièces que l'on n'a pas encore vues. Une pièce dont on doute se met de côté : elle revient à la fin, avec sa boîte. Le numéro de chaque pièce est dessous, et le haut dit combien il en reste.
- **Un tapis de tri à imprimer** : douze feuilles A4 à scotcher, avec des carreaux d'un tenon et des zones qui ont un nom. Les pièces posées dessus se reconnaissent mieux sur une photo. Demandez-le à Claude : le skill `sorting-mat` le fabrique.
- **Où va tout cela, sur la photo elle-même** : le skill `label-photo` trace un trait de chaque pièce à l'étiquette de sa boîte, et sait faire une page à envoyer sur un téléphone.
- **Quelques pièces en une image** : un script dessine chacune avec sa taille et sa boîte.
- **Pour les pages qui montrent un morceau de YoBriX** : le fichier `yobrix.js` pèse maintenant 155 Ko compressé, 8 de plus qu'avant.

## 0.16.0, 2026-12-30

- **Pour les enfants** : un troisième mode, qui trie par couleur dans quelques grandes boîtes. Dites quelles boîtes vous avez : chacune des douze couleurs a la sienne, ou la partage avec une couleur qui lui ressemble.
- **Un jeu** : une seule chose à faire à la fois, « Range 5 pièces rouges », avec la couleur et la boîte en grand ; puis une étoile, et le défi suivant. Trois étoiles par couleur, et une coupe quand tout est rangé. Rien n'est chronométré. Ce qui a une étoile garde sa boîte, même quand vous en ajoutez d'autres.
- **Sans savoir lire** : des couleurs, de grands codes, et une voix si on le veut, celle de l'ordinateur lui-même : rien n'est envoyé nulle part.
- **Les réglages restent aux parents** : ils sont derrière une petite multiplication.
- **Une étiquette de couleurs par boîte**, à imprimer et à coller.
- **Claude joue aussi** : il dit le défi suivant, à l'enfant ou au parent, et `win_star` donne l'étoile ; `place_colour` change la boîte d'une couleur.
- **Pour les pages qui montrent une pièce de YoBriX** : le fichier `yobrix.js` pèse maintenant 146 Ko compressé, 6 de plus qu'avant.

## 0.15.0, 2026-12-30

- **Pour les parents, ou pour un collectionneur** : un nouveau projet demande pour qui vous rangez. Pour les parents, la page montre d'abord la recherche, puis les boîtes, les sets et les étiquettes ; les règles et les réglages fins ne sont plus en vue. Le menu **Affichage** le change à tout moment : aucune pièce ne bouge, et rien n'est perdu. Un projet que vous avez déjà montre tout, comme avant.
- **Des boîtes suffisent pour commencer** : sans aucun set, YoBriX remplit vos boîtes avec les pièces que les sets contiennent d'habitude, dans leurs proportions habituelles. Les endroits comptent ; les quantités sont une estimation, et c'est dit. Les sets que vous ajoutez rendent le plan plus juste, et **J'ai aussi d'autres pièces que celles de ces sets** dit si les pièces habituelles comptent encore.
- **Une pièce que personne n'a comptée a aussi sa place** : quand les pièces habituelles comptent, la recherche regarde dans tout le catalogue, et dit avec lesquelles la ranger.
- **Claude sait pour qui c'est** : il lit le mode, le demande quand il n'y en a pas, et parle en conséquence ; `choose_mode` le change.

## 0.14.0, 2026-12-30

- **La recherche montre des images, sur toute la page** : chaque pièce trouvée avec son image, la boîte où elle va en grand, sa sorte (« Boîte 2 L », « Sachet 3 L »), et la grande boîte qui la contient. Avant, il fallait ouvrir un panneau et lire un tableau qui prenait la moitié d'un téléphone. L'endroit le plus probable vient en premier, et appuyer dessus ouvre la boîte.

## 0.13.1, 2026-12-30

- **La recherche comprend les mots de tous les jours** : « manette », « roues » ou « plaque 2x4 » sont trouvés. Elle ne connaissait que les noms anglais du catalogue, où une manette est un « Control Unit ».

## 0.13.0, 2026-12-29

- **Des onglets sur l'arbre de décision** : au bord droit de chaque feuille, les familles dont elle parle, dans la couleur de leurs boîtes. Chaque famille a la même place sur toutes les feuilles, et la première les montre toutes : on trouve la bonne feuille sans ouvrir la pile. Une famille qui continue le dit dans son titre.

## 0.12.0, 2026-12-29

- **Un arbre de décision** (**Arbre de décision : où va cette pièce ?**, dans le panneau **Étiquettes**) : une pièce en main, on répond à des questions courtes, « Elle est plate, avec des tenons dessus ? », puis à sa taille, « 1×8 à 1×16 », jusqu'à sa boîte. Il est fait d'après votre plan, et le suit quand il change. Ce que vous avez de plus nombreux à ranger est demandé d'abord, et la plus grande pièce est toujours montrée, avec sa taille.
- **Une petite étiquette par boîte**, toutes sur une feuille ou deux : son code, sa couleur, son symbole et son nom. Une valisette n'a que sa lettre ; les étiquettes de ses cases viennent aussi si vous le cochez.
- **[Que demander à Claude](docs/fr/prompts.md)** : une cinquantaine d'exemples à copier, de la première boîte aux étiquettes, avec une image de chaque feuille imprimée.

## 0.11.0, 2026-12-29

- **Une liste en images** (**Toutes les pièces, en images**, dans le panneau **Étiquettes**) : ce qui va à chaque endroit, dessiné comme sur les étiquettes, un endroit après l'autre sur des feuilles ordinaires. Pour ranger d'abord, et coller les étiquettes une fois que tout a trouvé sa place. Une boîte qui en contient d'autres dit lesquelles.

## 0.10.0, 2026-12-29

- **Une boîte qui en contient d'autres le dit sur ses étiquettes** : « Contient les boîtes » ou, quand elle a aussi des pièces, « Contient aussi les boîtes », avec le code et la couleur de chacune. Dans le panneau **Boîte**, `Rangée dans` dit où une boîte est gardée ; un assistant le fait avec `pack_boxes`. On peut l'enlever des étiquettes.

## 0.9.2, 2026-12-29

- La liste endroit par endroit suit les codes écrits sur les boîtes (1, 2, 3… puis A1, A2…), imprimée ou dans un tableur. Elle allait modèle par modèle : une boîte d'une autre taille était loin de son numéro.

## 0.9.1, 2026-12-29

- **Bien plus rapide avec peu de boîtes** : avec une seule valisette pour plusieurs sets, chaque réponse pouvait prendre vingt secondes ; elle vient maintenant aussitôt. Aucune pièce ne change de place.
- Le README donne des exemples réalistes de ce qu'on peut demander à Claude, de « j'ai ces sets et cette valisette » aux étiquettes. Le skill sait partir de rien, et demande les mesures des boîtes au lieu de les inventer.

## 0.9.0, 2026-12-29

- **Les vraies images des pièces** sur les étiquettes et les listes, à la place des dessins gris : une case à cocher dans le panneau **Étiquettes**. Chaque pièce est en gris, blanc ou noir quand vous l'avez ainsi, sinon dans une couleur que vous avez.
- **Récupérées sur Rebrickable, quand vous le dites** : la page dit combien ne sont pas sur votre ordinateur, et propose d'aller les chercher, avec un lien vers les conditions de Rebrickable. Elles restent chez vous, dans `data/photos`, et ne sont demandées qu'une fois.
- Pour les avoir, refaites le catalogue avec `yobrix catalogue` : il contient maintenant leurs liens. C'est pour la page que sert `yobrix page` ; ailleurs, les dessins restent.
- Rien ne s'imprime avant que toutes les images soient là.
- Le README dit comment installer les deux skills dans Claude Code, avec un message à coller dans l'application Claude Desktop, et quoi leur demander. Sans Node, Claude demande s'il doit l'installer.

## 0.8.0, 2026-12-29

- **Une place pour les pièces sans taille connue** : animaux, cheveux, rails de train. Elles vont avec celles qui leur ressemblent, dans la page, la recherche et les outils d'un assistant, comme elles le faisaient déjà sur les étiquettes. « Taille inconnue » est écrit à côté, pour vérifier à la main. Aucune autre pièce ne bouge.
- Une pièce dont rien de sa catégorie n'est dans les boîtes va avec sa famille, sur les étiquettes aussi.
- Les planches d'autocollants ne comptent plus parmi les pièces sans place.

## 0.7.0, 2026-12-29

- **Des boîtes nommées d'après leur contenu** : « Pentes », « Briques 1×2 », « Tuile 1×4 ». Des noms courts, dans votre langue, par le menu **Boîtes** ou le panneau **Bilan**. Les noms que vous avez écrits ne sont jamais remplacés ; ceux donnés ainsi suivent le contenu quand vous le redemandez.
- Un assistant fait de même avec `name_after_content`.

## 0.6.0, 2026-12-29

- **À voir** : des images et des films de la page dans le README et la documentation, et le projet qu'ils montrent, [la salle de jeux](examples/playroom.yobrix.json), avec ses noms, ses couleurs et ses symboles.
- Un assistant sait quelles boîtes reçoivent des pièces, et combien, quand un set s'ajoute.
- `yobrix plan … | head` ne finit plus par une erreur, et la recherche compte sans faute de pluriel.

## 0.5.0, 2026-12-29

- **Avec un assistant** : Claude, ou tout autre qui parle MCP, trouve une pièce, ajoute des sets, nomme les boîtes et déplace des pièces. Il ne fait que lire, sauf si vous dites autrement, et **Annuler** défait ce qu'il a fait.
- **La page dans un fichier** : `yobrix page my-bricks.yobrix.json` y écrit à chaque changement, et montre aussitôt ce qu'un autre programme y écrit.
- **Dans n'importe quelle page** : `Sorter`, `Boxes`, `Finder`, `Sets`, `Rules` et `Labels`, en un seul fichier, par un script ou en balises comme `<yobrix-boxes>`.
- **Dans un terminal** : `yobrix do` se sert des outils d'un assistant, `yobrix list` écrit les listes pour un tableur.
- **Deux skills** pour Claude Code : trier des briques, et mettre YoBriX dans une page.

## 0.4.0, 2026-12-29

- **Des étiquettes à imprimer**, sur n'importe quelle face d'une boîte : le fond des cases, le dessus, les côtés, sous le couvercle. Chacune montre un nom, les pièces, ou les deux, et contient toutes ses pièces.
- **Une image de chaque pièce**, en gris, dessinée sur votre ordinateur d'après LDraw. Une pièce et ses versions imprimées en ont une seule. Relancez `yobrix catalogue` pour les avoir : la page demande le nouveau catalogue.
- **Le plan d'une boîte** à cases, chacune à sa place, en A4 en deux moitiés ou en A3.
- **Trois listes** : toutes les pièces par numéro, set par set, et endroit par endroit, avec ce qu'il y aura une fois démontés les sets qui restent montés.
- Un panneau **Étiquettes**, et `Ctrl+P`. Ce que vous choisissez est gardé dans le projet.

## 0.3.0, 2026-12-29

- **Une page où ranger** : vos boîtes et leurs cases, avec leurs couleurs, leurs symboles et leurs noms. Claire ou sombre, sur ordinateur ou téléphone. `npm start` l'ouvre.
- **Déplacer à la souris** : une case sur une autre, ou seulement quelques pièces. Une pièce ne va jamais là où elle n'entre pas. Tout s'annule et se refait.
- **Ce qui est rangé y reste** : dites qu'une case est faite, et un nouveau set ne cherche une place que pour ses propres pièces. **Refaire le plan** recommence avec le reste.
- **Des panneaux** pour les sets, les pièces, les boîtes et les règles, et une recherche qui éclaire les cases où est une pièce.
- **Un projet s'ouvre et s'enregistre comme un fichier**, et le navigateur garde ce que vous faites en attendant.
- `yobrix page` sert la page sur cet ordinateur, et à lui seul.

## 0.2.0, 2026-12-29

- **Le tri par famille**, comme on le fait à la main : les plaques avec les plaques, une case pour chaque pièce courante, des sachets pour les grosses. Les boîtes vont des pièces courtes aux longues.
- **Des cloisons qui s'enlèvent** : une pièce de trop pour une case en a deux, et le plan dit quelle cloison enlever. Les murs fixes sont connus.
- **Des boîtes dans une boîte** : celles que vous portez dans un bac y prennent de la place, et le plan dit s'il y en a trop.
- **Combien de boîtes il faut** pour ne rien mélanger, à la fin de `yobrix plan`.
- **Une couleur, un symbole et un code court** pour chaque boîte, gardés dans le projet pour la page et les étiquettes à venir.
- La boîte des figurines peut être partagée avec d'autres pièces.

## 0.1.0, 2026-12-29

- **Un plan de ce qui va où**, d'après vos sets et vos boîtes. Une pièce reste avec ses versions imprimées, et ne va que là où elle entre.
- **Des règles** : une catégorie, une pièce, un mot ou une taille va dans une boîte ou dans certaines de ses cases ; les figurines ensemble ; les plus petites pièces dans les plus petites cases.
- **Un projet dans un fichier**, qui dit où il est faux quand il l'est.
- **Un catalogue** de 28 496 sets et 64 880 pièces, que chaque ordinateur fabrique pour lui-même.
- **Une ligne de commande** : `catalogue`, `new`, `plan` et `where`, en anglais et en français.
