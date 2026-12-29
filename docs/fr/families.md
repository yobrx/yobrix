# Trier par famille

`families`, dans un projet, range comme on le ferait à la main : ce qui se ressemble est ensemble, et l'on sait quelle boîte ouvrir sans compter. Sans
lui, chaque case est remplie au même taux : voir [comment se fait un plan](plan.md).

```json
"families": { "commonFrom": 25, "commonUpTo": 2 }
```

| Champ | Ce qu'il dit |
| --- | --- |
| `commonFrom` | À partir de combien d'exemplaires une pièce a sa propre case |
| `commonUpTo` | Le volume en cm³ au-delà duquel elle n'en a jamais ; 0 pour aucune limite |
| `common`, `boxes`, `bulk` | Le contenant des pièces courantes, celui des familles, celui des grosses pièces. Ceux qui ne sont pas nommés sont choisis |
| `moved` | Les catégories que vous mettez dans une autre famille : `{ "Rock": "bricks" }` |

![Les règles de la page, avec le tri par famille](images/rules.webp)

## Les étapes

1. Vos règles, dans leur ordre. La règle `small` est laissée de côté : les plus petites cases sont pour les pièces courantes.
2. Une pièce qu'une règle a placée est rejointe par le reste de ses exemplaires, tant qu'il y a de la place.
3. **Les pièces courantes** ont chacune une case, les plus petites d'abord quand les cases manquent. Une pièce de trop pour une case en a deux, si la cloison s'enlève.
4. **Chaque famille a ses boîtes**, des pièces les plus courtes aux plus longues, toutes celles d'une longueur ensemble quand cela ne coûte pas une boîte de plus.
5. **Les grosses pièces** ont les sachets : grandes plaques, vitres, roues et le reste.
6. Ce qui déborde va dans les contenants en réserve, qui n'ont pas d'autre usage. Puis, en dernier recours, on mélange là où il y a de la place.

Les boîtes se suivent dans l'ordre des familles, et ne sont pas renumérotées.

## Les familles

`plates` (plaques), `plates-special` (plaques spéciales), `plates-shaped` (plaques rondes et ailes), `tiles` (tuiles), `bricks` (briques),
`bricks-special` (briques spéciales), `slopes` (pentes), `curves` (courbes), `technic`, `bars` (barres et charnières), `nature`, `figures` (figurines),
`large-plates` (grandes plaques), `windows` (vitres et panneaux), `wheels` (roues), `misc` (divers). Chaque catégorie du catalogue en a une, écrite dans
`src/model/families/families.ts`. Une plaque de quatre tenons de large est toujours une grande plaque.

## Les cloisons qui s'enlèvent

Avec `removable`, la cloison entre deux cases voisines d'un contenant s'enlève : 1 et 2, 3 et 4. `walls` nomme les cases que suit un mur fixe, et les
paires se comptent de nouveau à partir de là. La case qui reste seule entre une paire et un mur peut rejoindre la paire : trois cases n'en font alors qu'une.

Le plan dit quelles cloisons enlever. Une fois que c'est fait, écrivez la case dans `joined`, comme `"1.4"` : rien ne bouge, et ce n'est plus demandé.

## Ce qu'il faut acheter

`needsOf` refait le plan avec autant de boîtes que l'on veut, et dit combien servent. `yobrix plan` le dit à la fin.
