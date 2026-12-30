# Comment se fait un plan

`makePlan` prend ce qu'il y a à ranger, les contenants et les règles, et donne ce que reçoit chaque case. Les mêmes choses donnent toujours le même
plan : rien n'est tiré au hasard, et la langue n'y change rien.

## Trois règles qui ne plient jamais

- **Une pièce ne va que là où elle entre.** Ses trois mesures, tournées au mieux, tiennent dans celles de la case.
- **Une pièce sans taille connue va avec celles qui lui ressemblent** : ses versions, sinon là où une règle l'envoie, sinon le plus gros de sa catégorie,
  sinon sa famille. Elle ne compte pour aucune place et ne déplace rien ; c'est à la main de vérifier qu'elle entre. Les planches d'autocollants ne se rangent pas.
- **Une pièce et ses versions imprimées sont dans une seule case**, toutes couleurs ensemble, sauf si aucune case ne peut les contenir en entier ou
  n'a plus la place. `split` dit lesquelles sont coupées, et `forced` celles qu'aucune case n'aurait pu contenir.

## Les étapes

Avec `families`, les étapes 2 à 4 sont autres : voir [trier par famille](families.md).

1. Les règles, dans leur ordre. Chacune prend ses pièces et ses cases avant la suivante.
2. Le reste est réparti : chaque case est remplie au même taux, les plus grandes catégories dans les plus grandes cases, une catégorie dans des cases qui se suivent.
3. Ce qui n'a pas trouvé de place est essayé de nouveau dans toutes les cases qu'aucune règle ne garde.
4. Les exemplaires et les cases sont numérotés selon l'alphabet de leurs catégories, sauf ceux qu'une règle nomme.
5. Ce qui n'a toujours pas de place est dit, avec la raison : `size` (taille), `room` (place) ou `rule` (règle) ; et combien d'exemplaires de chaque contenant suffiraient.

`fill` est la part d'une case que l'on peut remplir. Les briques laissent des vides entre elles, et une main doit y entrer : 0,75 est un bon début.

## Les pièces habituelles

Avec `withUsual`, pour qui ne donne pas la liste de tous ses sets, les pièces des sets ne sont pas seules : les 1500 sortes les plus vues dans les sets depuis 2005 s'y ajoutent,
dans leurs proportions habituelles. Les boîtes disent combien : 60 % de la place d'une boîte, 40 % de celle d'une valisette, moins ce que prennent les pièces des sets. Une petite place ne reçoit que les sortes les plus habituelles.

Les quantités sont alors une estimation. Quand les boîtes ou les sets changent, elles changent aussi, et le plan avec elles, sauf [ce qui ne bouge plus](#ce-qui-ne-bouge-plus).

## Vos règles

| Sorte | Ce qu'elle fait |
| --- | --- |
| `place` | Les pièces d'une catégorie, d'un numéro, avec un mot dans leur nom ou qui tiennent dans une taille vont dans un contenant, ou dans certains de ses exemplaires et de ses cases |
| `figures` | Les têtes, les corps, les cheveux et les outils des figurines vont ensemble dans un seul exemplaire ; avec `isShared`, d'autres pièces peuvent prendre la place qui reste |
| `small` | Les plus petites pièces, quelle que soit leur catégorie, vont dans les plus petites cases |

Avec `only`, ce qui ne tient pas à la place d'une règle ne va nulle part ailleurs. Avec `reserve`, rien d'autre ne va à cette place.

## Ce qui ne bouge plus

Avec `held`, les cases qu'il nomme prennent d'abord les pièces qu'il dit, tant qu'il en reste, et les étapes ne s'occupent que du reste. Un exemplaire
gardé garde aussi son numéro. La [page](page.md#le-plan-qui-reste) le remplit dès que quelque chose est rangé ou déplacé.
