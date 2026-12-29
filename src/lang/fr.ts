import type { Words } from './en.ts';

export const fr: Words = {
  'usage': `yobrix catalogue [--to dossier] [--from dossier]
    fabrique le catalogue des sets et des pièces, avec les fichiers de Rebrickable et de LDraw
yobrix plan <projet> [--catalogue dossier]
    dit ce qui va dans chaque case
yobrix where <projet> <pièce> [--catalogue dossier]
    dit où va une pièce
yobrix new <projet>
    écrit un projet vide

La langue suit celle de l'ordinateur ; YOBRIX_LANG=fr ou en la fixe.`,
  'catalogue.missing': 'Aucun catalogue dans {folder}. Pour le fabriquer : yobrix catalogue',
  'catalogue.download': '{file} : téléchargement depuis {from}',
  'catalogue.refused': '{file} ne peut pas être téléchargé depuis {from} : {why}',
  'catalogue.sources': 'Lecture des dessins de LDraw',
  'catalogue.measured': '{measured} pièces mesurées sur {parts}',
  'catalogue.done': 'Le catalogue est dans {folder} : {sets} sets, {parts} pièces, {size} Mo',
  'catalogue.credit': 'Sets et pièces : Rebrickable. Mesures : d\'après la bibliothèque de pièces LDraw, CC BY 2.0 / 4.0.',
  'project.exists': '{file} existe déjà : rien n\'est écrit',
  'project.written': 'Écrit : {file}',
  'project.unreadable': '{file} ne peut pas être lu : {why}',
  'project.json': '{file} n\'est pas un projet YoBriX',
  'project.field': '{file} : {where} manque, ou n\'est pas ce qu\'il faut',
  'project.twice': '{file} : le même identifiant est là deux fois, dans {where}',
  'project.newer': '{file} vient d\'une version plus récente de YoBriX',
  'plan.sets': '{pieces} pièces à ranger, {parts} références, {litres} litres',
  'plan.unknown': 'Absents du catalogue : {sets}',
  'plan.cell': '{unit}, case {cell}',
  'plan.contents': '{pieces} pièces, remplie à {share} %',
  'plan.empty': 'Vides : {count}',
  'plan.unplaced': 'Pas de place pour {pieces} pièces : {items}',
  'plan.buy': 'À acheter, au choix : {choices}',
  'plan.partitions': 'Cloisons à enlever, après : {cells}',
  'plan.needs': 'Pour ne rien mélanger : {needs}',
  'plan.need': '{takes} × {container} (vous en avez {has})',
  'plan.overpacked': 'Les boîtes rangées dedans ne semblent pas y entrer : {units}',
  'plan.unmeasured': '{parts} références sans taille connue ne sont dans aucune case : {pieces} pièces',
  'where.unknown': 'Le catalogue ne connaît pas la pièce {part}',
  'where.nowhere': '{part} {name} : absente de ce plan',
  'where.here': '{part} {name} : {places}',
};
