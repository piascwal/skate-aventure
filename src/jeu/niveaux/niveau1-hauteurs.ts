/* Niveau 1, deuxième moitié : on prend de la hauteur.
   Les murs du port (ressorts au pied des murs, en escalier jusqu'aux toits), sauts de mur en mur, longue
   rampe, puis le chantier naval (barres qui partent du sol, étage, mur du bassin, deux murs à grimper).
   Rater un ressort fait rester sur le quai, qui passe devant les murs : on retrouve toujours le chemin. */
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { type Constructeur } from './constructeur';
import { MURET, poseModule } from './modules-illustres';
import { murApres, mursEnEscalier, rampeVersLeQuai } from './murs';

/** Les murs du port, en escalier depuis le quai : ressort au pied de chacun, le dernier est le plus haut. */
const MURS_DU_PORT = [
  { montee: 220, largeur: 900 },
  { montee: 220, largeur: 800 },
  { montee: 200, largeur: 1300 },
];

/** Les toits : du haut des murs, on saute de mur en mur, puis une rampe redescend vers le quai. */
function toits(k: Constructeur, sol: Trace, haut: Trace, xFin: number): void {
  const debut = haut.points[0]!;
  poseModule(k, MURET, debut.x + 420, debut.y, 300);
  k.etoilesLigne(debut.x + 440, debut.y - 80, 7, 40);
  const t1 = murApres(k, sol, haut, {
    ecart: 200,
    chute: 90,
    largeur: 1400,
    nom: 'ENTRE LES MURS',
    points: 600,
  });
  const d1 = t1.points[0]!;
  k.rail(d1.x + 400, d1.y - 46, 420, 0);
  k.etoilesLigne(d1.x + 420, d1.y - 96, 8, 44);
  const t2 = murApres(k, sol, t1, { ecart: 230, chute: 0, largeur: 900, nom: 'LE GRAND ÉCART', points: 800 });
  const d2 = t2.points[0]!;
  k.rail(d2.x + 300, d2.y - 46, 360, 20);
  rampeVersLeQuai(k, sol, t2, xFin);
}

/** Les murs du port et les toits. Sous les murs, le quai a ses propres surprises. */
export function tourDesGrues(k: Constructeur, sol: Trace, x: number, xFin: number): void {
  const haut = mursEnEscalier(k, sol, x, MURS_DU_PORT);
  toits(k, sol, haut, xFin);
  k.etoilesLigne(x - 200, k.yA(sol, x) - 26, 5, 34);
  k.balise(sol, x - 300);
  k.public(sol, x - 700, x - 260);
  k.etoilesSol(sol, x + 700, 8);
  k.pnj('roller', sol, x + 1400, x + 1900);
  k.boost(sol, x + 2200);
  k.railSur(sol, x + 2600, 46, 380, 0);
}

/** Barre qui part du sol et monte : on la prend en roulant (joystick vers le bas : on passe dessous). */
export function barreMontante(
  k: Constructeur,
  sol: Trace,
  x: number,
  longueur: number,
  montee: number,
): void {
  const barre = k.rail(x, k.yA(sol, x), longueur, -montee, 0);
  k.embranche(sol, barre, x);
  k.etoilesLigne(x + 40, k.yA(sol, x) - 50, Math.round(longueur / 50), 50, (montee * 50) / longueur);
}

/** Le chantier naval : barres montantes, étage de la cale sèche, mur du bassin, puis deux murs à grimper. */
export function chantier(k: Constructeur, sol: Trace, x: number, xFin: number): void {
  k.balise(sol, x);
  barreMontante(k, sol, x + 400, 420, 120);
  k.pnj('trottinette', sol, x + 900, x + 1200);
  barreMontante(k, sol, x + 1500, 360, 90);
  const y0 = k.yA(sol, x + 2200);
  const cale = new Tortue(x + 2200, y0).pente(360, 200, 110).droit(700).bosse(300, 50).droit(500);
  const etage = k.ajoute(cale, 'plateforme');
  k.embranche(sol, etage, x + 2200);
  k.rail(x + 2700, y0 - 246, 400, 0);
  k.etoilesAuDessus(etage, x + 3400, 40, 6, 40);
  const bassin = murApres(k, sol, etage, {
    ecart: 200,
    chute: 60,
    largeur: 1000,
    nom: 'LE BASSIN',
    points: 600,
  });
  rampeVersLeQuai(k, sol, bassin, xFin);
  k.pnj('roller', sol, x + 2600, x + 3000);
  k.etoilesSol(sol, x + 3100, 8);
  const haut = mursEnEscalier(k, sol, xFin + 500, [
    { montee: 200, largeur: 600 },
    { montee: 160, largeur: 700 },
  ]);
  const d = haut.points[0]!;
  k.rail(d.x + 200, d.y - 46, 380, 30);
  rampeVersLeQuai(k, sol, haut, xFin + 3200);
}
