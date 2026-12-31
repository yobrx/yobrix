# Le catalogue

YoBriX doit savoir ce que contient chaque set et la taille de chaque pièce. Ni l'un ni l'autre n'est dans ce dépôt : `yobrix catalogue` les fabrique
sur votre ordinateur.

- **Rebrickable** donne à télécharger [ses listes](https://rebrickable.com/downloads/) de sets, de pièces et d'inventaires, environ 16 Mo. Lisez
  [ses conditions](https://rebrickable.com/terms/) avant de donner un catalogue à d'autres, ou d'en mettre un sur un site.
- **LDraw** donne [sa bibliothèque de pièces](https://library.ldraw.org), 146 Mo, sous CC BY 2.0 ou 4.0 : qui montre ses tailles ou ses dessins la nomme.

Les fichiers sont gardés dans `data/sources`, et seuls ceux qui manquent sont téléchargés. Pour en avoir de plus récents, retirez les anciens et
recommencez. `--from` les lit ailleurs, et `--to` écrit le catalogue ailleurs.

## Ce que contient un set

La première version de sa liste, avec les pièces de ses figurines et des sets dont il est fait. Les pièces de rechange sont comptées à part.

## La taille d'une pièce

La boîte autour de son dessin. Quand une pièce n'en a pas, celui de la pièce dont elle est une version est pris, puis celui d'un numéro plus simple :
une tête imprimée est aussi grande qu'une tête unie. 26 095 pièces sur 64 880 n'ont pas de taille, surtout des objets dérivés, des autocollants et du Duplo : elles
sont dites à part, et ne sont dans aucune case.

## À quoi ressemble une pièce

Son dessin, en gris, vu de dessus et de côté. 5 793 images suffisent à tous les sets : une pièce et ses impressions ont la même. Elles prennent le plus
gros du temps de `yobrix catalogue`, deux ou trois minutes.

`photos.json.gz` (1,2 Mo) contient les liens des vraies images, comme Rebrickable les donne dans ses listes, pour chaque couleur d'une pièce. Les images
elles-mêmes ne sont pas dans le catalogue : [la page récupère celles de vos pièces](labels.md#les-images) quand vous le dites.

## Ses fichiers

`catalogue.json.gz` (1,5 Mo) contient les pièces, les couleurs et les noms des sets. Le contenu des sets est coupé en 256 fichiers, de `sets-0.json.gz`
à `sets-255.json.gz`, environ 25 Ko chacun : une page ne lit que ceux de ses sets. Les images des pièces sont dans `pictures-0.json.gz` et les 90 suivants, 23 Mo pour tout le
catalogue : les pièces présentes dans le plus de sets passent en premier, et une page en lit donc peu. `openCatalogue` reçoit la façon de lire un fichier, et le déballe lui-même.

`usual.json.gz` (8 Ko) contient [les pièces habituelles](plan.md#les-pièces-habituelles), comptées quand le catalogue est fabriqué. Avec un catalogue d'avant la version 0.15.0, elles sont comptées à partir des sets quand il les faut.

`alike.json.gz` (14 Ko) dit quelles pièces peuvent en remplacer une autre, d'après Rebrickable. Sans lui, avec un catalogue d'avant la version 0.18.0, [collecter un set](page.md#un-set-à-collecter) propose moins de remplacements.
