/* Niveau 1, dernière partie : la jetée, avant la demi-lune de l'arrivée.
   Barres en série bien espacées (on saute de l'une à l'autre avec le temps d'un trick), une barre qui
   s'envole, puis une tour de conteneurs suspendus jusqu'au chemin du phare, et la grande descente. */
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { type Constructeur } from './constructeur';
import { barreMontante, bondsAuDessusDuVide, descente, tour } from './niveau1-hauteurs';

/** on se pose un peu après le début de la plateforme d'arrivée */
const MARGE_ARRIVEE = 260;
/** écart entre deux barres de la série : le pop de sortie suffit pour un flip */
const ECART_BARRES = 620;

function barresEnSerie(k: Constructeur, sol: Trace, x: number): void {
  for (let i = 0; i < 3; i++) {
    const xi = x + i * ECART_BARRES;
    k.railSur(sol, xi, 46 + i * 8, 320, i % 2 ? 16 : 0);
    k.etoilesArc(xi + 320, k.yA(sol, xi + 320) - 80, 5, ECART_BARRES - 320, 70);
  }
}

/** Le chemin du phare, tout en haut : barre, bonds au-dessus du vide, barre, puis on redescend. */
function cheminDuPhare(k: Constructeur, sol: Trace, x: number, xFin: number): void {
  const arrivee = tour(k, sol, x, 4, 160);
  const chemin = new Tortue(arrivee.x - MARGE_ARRIVEE, arrivee.y).droit(800).bosse(300, 40).droit(300);
  const t = k.ajoute(chemin, 'plateforme');
  k.rail(arrivee.x + 160, arrivee.y - 46, 380, 0);
  k.etoilesLigne(arrivee.x + 180, arrivee.y - 96, 7, 44);
  const pose = bondsAuDessusDuVide(k, t, 3, 380);
  const fin = new Tortue(pose.x - MARGE_ARRIVEE, pose.y).droit(700);
  k.rail(pose.x + 60, pose.y - 46, 400, 24);
  descente(k, sol, fin, xFin);
}

export function jetee(k: Constructeur, sol: Trace, x: number): void {
  k.balise(sol, x);
  barresEnSerie(k, sol, x + 300);
  k.pnj('roller', sol, x + 1900, x + 2200);
  k.boost(sol, x + 2400);
  barreMontante(k, sol, x + 2600, 500, 160);
  k.etoilesSol(sol, x + 4300, 6);
  cheminDuPhare(k, sol, x + 4900, x + 10000);
  k.pnj('trottinette', sol, x + 5200, x + 5600);
  k.pigeon(sol, x + 6100);
  k.pigeon(sol, x + 6130);
  k.public(sol, x + 9400, x + 10200);
}
