# Avec un assistant, ou un programme

Claude, ou tout assistant qui parle le Model Context Protocol (MCP), peut lire un projet et le changer, pendant que vous regardez les boîtes dans la page. Les
mêmes outils marchent dans un terminal.

![Un assistant nomme une boîte et échange deux cases : la page le montre aussitôt](images/with-an-assistant.gif)

## La page et l'assistant sur un seul fichier

```bash
npm run yobrix -- page my-bricks.yobrix.json
```

La page travaille alors dans ce fichier : chaque changement y est écrit aussitôt, et ce qu'un autre programme y écrit se voit aussitôt. **Annuler** défait aussi ce
qu'a fait l'assistant. Si les deux écrivent en même temps, le fichier l'emporte, et le vôtre est à un **Annuler**. Le panneau **Assistant** donne la commande qui en branche un :

```bash
claude mcp add yobrix -- node /path/to/yobrix/src/computer/command-line.ts mcp /path/to/my-bricks.yobrix.json --catalogue /path/to/catalogue
```

Ce qui suit `--` vaut pour tout assistant qui lance ses propres serveurs. Sans `--write` à la fin, il lit, dit ce que ferait un changement, et ne change rien.

## Les outils

| Outil | Ce qu'il fait |
| --- | --- |
| `read_project`, `read_cells` | Les sets, les boîtes, les règles et ce qui manque ; ce que contient chaque case |
| `choose_mode` | Pour les enfants, les parents ou un collectionneur : ce que montre la page, et comment parle l'assistant |
| `win_star`, `place_colour` | Dans [le jeu des enfants](kids.md) : donne une étoile ; change la boîte d'une couleur |
| `find_parts`, `find_sets`, `read_sets` | Où va une pièce ; un set du catalogue ; ce qu'apporterait un set |
| `collect_set` | Quoi prendre pour construire un set, boîte après boîte, et ce qui peut remplacer une pièce introuvable |
| `add_sets`, `change_set` | Ajoute des sets ; change leur nombre, et s'ils restent montés |
| `add_box`, `change_box`, `name_places` | Ajoute une sorte de boîte ; la change ; nomme boîtes et cases, avec une couleur et un symbole |
| `pack_boxes` | Dit que des boîtes sont portées dans une plus grande, ou les en sort |
| `name_after_content` | Donne aux boîtes et aux cases un nom court qui dit leur contenu, sauf à celles que vous avez nommées |
| `add_rule`, `switch_rule`, `change_sorting` | Ce qui va où, et comment tout est trié |
| `move_parts`, `swap_cells`, `mark_put_away`, `plan_anew` | Comme à la souris dans [la page](page.md) |
| `undo` | Défait son dernier changement, sauf si quelqu'un a écrit depuis ; seulement par MCP, avec `--write` |

Chacun de ceux qui changent prend `onlyTry`, qui dit ce qui se passerait et ne change rien. Aucun ne retire un set, une boîte ou une règle : c'est à vous, dans la page.

## Dans un terminal

```bash
npm run yobrix -- do my-bricks.yobrix.json find_parts '{"words":"plate 2x4"}'
npm run yobrix -- do my-bricks.yobrix.json add_sets '{"numbers":["31165"],"onlyTry":true}'
npm run yobrix -- list my-bricks.yobrix.json --by place
```

`yobrix tools` les dit tous, avec ce qu'ils prennent. `yobrix list` écrit une liste pour un tableur, par numéro (`number`), par set (`set`) ou par endroit
(`place`). Ici, rien ne défait un changement : gardez une copie.

## Les skills

Ce dépôt est aussi un plugin de Claude Code, avec quatre skills : `sorting-mat`, pour imprimer [un tapis](labels.md#le-tapis-de-tri) où poser les pièces, `sort-bricks`, pour trier, nommer et imprimer, `label-photo`, pour dire sur
une photo où va chaque pièce et préparer la table que [la page range](page.md#une-table-à-ranger), et `embed-yobrix`, pour mettre un morceau dans une page. Le [README](../../README.fr.md#avec-claude-code) dit comment s'en servir. Dans Claude Code, puis depuis une copie :

```text
/plugin install yobrix --marketplace yobrx/yobrix
```

```bash
claude --plugin-dir /path/to/yobrix
```

## Ce qui sort

YoBriX n'envoie rien. Ce que lit un assistant, vos sets, vos boîtes et leurs noms, va à ceux qui le font tourner. La page n'est servie qu'à cet ordinateur, et
refuse ce que lui demande un autre site.
