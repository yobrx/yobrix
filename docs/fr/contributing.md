# Contribuer

## Comment le code s'écrit

- L'anglais pour les noms, les commentaires, les tests et les tickets ; la documentation en anglais et en français, page pour page.
- Un fichier commence par une phrase qui dit de quoi il parle. Un commentaire dit pourquoi, jamais ce que le code dit déjà.
- Aucun texte pour une personne dans le code : une clé, et ses mots dans `src/lang`, dans chaque langue.
- Le modèle est pur et ne sait rien de ce qui l'entoure. Ce qui vient du dehors est `unknown` jusqu'à ce qu'on l'ait vérifié.
- Aucun paquet n'est ajouté sans demander d'abord.
- Les fichiers se nomment `kebab-case.ts`, et les lignes tiennent en 140 caractères.

## Les limites

`tests/quality.test.ts` les garde, et `npm run quality` montre si elles sont proches : 300 lignes de code par fichier, 60 par fonction, 20 chemins à travers
elle, 4 blocs l'un dans l'autre, 6 paramètres, pas 60 mots écrits deux fois, rien de donné à personne, aucun fichier du modèle sans test.

`tests/quality.known.json` est pour ce qui dépasse une limite. Il est vide, et le reste.

## Un plan ne change pas par accident

Des gens impriment des étiquettes d'après un plan. Quand le moteur change, les plans d'avant doivent rester les mêmes, au dernier chiffre près, sauf si
les changer est le but : c'est alors dit dans la liste des changements.

## Les images

`npm run build`, puis `npm run pictures` les reprend toutes, et filme les gestes, dans les deux langues, dans la page telle qu'elle est ; avec des noms, celles-là
seulement. Leur projet est `examples/playroom.yobrix.json` : jamais le sien. Il faut Chrome, ffmpeg, Poppler et le catalogue. Regardez chacune avant de la donner.

## Vérifier

```bash
npm run typecheck && npm run build && npm test
npm run hooks
```

La seconde ligne, une fois, fait vérifier Git avant chaque commit et chaque envoi.
