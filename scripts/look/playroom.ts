// The project that the pictures show: `examples/playroom.yobrix.json`, and the same with its names in French.
import { readFileSync } from 'node:fs';
import type { Language } from '../../src/i18n/words.ts';
import { type Project, readProject } from '../../src/model/project/project.ts';

const IN_FRENCH: [string, string][] = Object.entries({
  'The playroom': 'La salle de jeux', 'Plates and tiles': 'Plaques et tuiles', 'Bricks and details': 'Briques et détails',
  'Thick plates': 'Plaques épaisses', 'Corner plates': 'Plaques en angle', 'Jumper plates': 'Plaques à 1 tenon', 'Open round plates': 'Plaques rondes creuses',
  'Round plates': 'Plaques rondes', 'Rounded plates': 'Plaques arrondies', 'Tiles with a pin': 'Tuiles à tige', 'Half circles': 'Demi-cercles',
  'Studs on 2 sides': 'Tenons sur 2 côtés', 'Stud on 1 side': 'Tenon sur 1 côté', '2 studs on the side': '2 tenons sur le côté', 'Scrolls': 'Volutes',
  'Tall side studs': 'Hautes à tenons', 'Clip bricks': 'Briques à pince', 'Masonry': 'Mur de pierre', 'Round bricks': 'Briques rondes',
  'Small slopes': 'Petites pentes', 'Long slopes': 'Pentes longues', 'Curved tops': 'Dessus arrondis', 'Curved slopes': 'Pentes courbes',
  'Small wedges': 'Petits biseaux', 'Flowers': 'Fleurs', 'Corner panels': 'Panneaux d’angle', 'Special plates': 'Plaques spéciales',
  'Small bricks': 'Petites briques', 'Large bricks': 'Grandes briques', 'Special bricks': 'Briques spéciales', 'Slopes': 'Pentes', 'Curves': 'Courbes',
  'Arches': 'Arches', 'Technic': 'Technic', 'Bars': 'Barres', 'Plants': 'Plantes', 'Large plates': 'Grandes plaques',
  'Windows and doors': 'Portes et fenêtres', 'Wheels': 'Roues', 'Odds and ends': 'Divers', 'Figures': 'Personnages', 'Plates': 'Plaques', 'Tiles': 'Tuiles',
  'Case': 'Mallette', 'Box': 'Boîte', 'Bag': 'Sac',
});

function inFrench(name: string): string {
  const [, word, size] = /^(Plate|Tile|Bricks?) (\d×\d)$/.exec(name) ?? [];
  if (word) return `${{ Plate: 'Plaque', Tile: 'Tuile', Brick: 'Brique', Bricks: 'Briques' }[word]} ${size}`;
  const found = IN_FRENCH.find(([english]) => english === name);
  if (!found) throw new Error(`“${name}” has no French name in scripts/look/playroom.ts`);
  return found[1];
}
const named = (names: Record<string, string> = {}) => Object.fromEntries(Object.entries(names).map(([at, name]) => [at, inFrench(name)]));

export function playroom(lang: Language): Project {
  const project = readProject(readFileSync('examples/playroom.yobrix.json', 'utf8'));
  if (lang === 'en') return project;
  return {
    ...project, name: inFrench(project.name),
    containers: project.containers.map((one) => ({
      ...one, name: inFrench(one.name), unitNames: named(one.unitNames), ...(one.cellNames && { cellNames: named(one.cellNames) }),
    })),
  };
}
