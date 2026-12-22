/* Niveau 1, dernière partie : la jetée, avant la demi-lune de l'arrivée.
   Barres en série bien espacées (on saute de l'une à l'autre avec le temps d'un trick), une barre qui
   s'envole, puis les murs de la jetée en escalier jusqu'au chemin du phare, et la grande rampe. */
import { type Trace } from '../geometrie/trace';
import { type Constructeur } from './constructeur';
import { barreMontante } from './niveau1-hauteurs';
import { adosse } from './massifs';
import { boucleVolante, tremplinDeVol } from './voltige';
import { murApres, mursEnEscalier, rampeVersLeQuai } from './murs';
/** écart entre deux barres de la série : le pop de sortie suffit pour un flip */
const ECART_BARRES = 760;

function barresEnSerie(k: Constructeur, sol: Trace, x: number): void {
  for (let i = 0; i < 3; i++) {
    const xi = x + i * ECART_BARRES;
    k.railSur(sol, xi, 46 + i * 8, 320, i % 2 ? 16 : 0);
    k.etoilesArc(xi + 320, k.yA(sol, xi + 320) - 80, 5, ECART_BARRES - 320, 70);
  }
}

/** Le chemin du phare, tout en haut des murs de la jetée : barres, saut vers le phare, puis on redescend. */
function cheminDuPhare(k: Constructeur, sol: Trace, x: number, xFin: number): void {
  const haut = mursEnEscalier(k, sol, x, [
    { montee: 220, largeur: 700 },
    { montee: 220, largeur: 700 },
    { montee: 200, largeur: 1100 },
  ]);
  const d = haut.points[0]!;
  k.rail(d.x + 300, d.y - 46, 380, 0);
  k.etoilesLigne(d.x + 320, d.y - 96, 7, 44);
  const phare = murApres(k, sol, haut, {
    ecart: 240,
    chute: 80,
    largeur: 1200,
    nom: 'LE SAUT DU PHARE',
    points: 800,
  });
  const p = phare.points[0]!;
  k.rail(p.x + 300, p.y - 46, 400, 24);
  rampeVersLeQuai(k, sol, phare, xFin);
}

export function jetee(k: Constructeur, sol: Trace, x: number): void {
  k.balise(sol, x);
  barresEnSerie(k, sol, x + 300);
  k.pnj('roller', sol, x + 1900, x + 2200);
  // après le transfert du quai : la boucle volante, juste avant les murs du phare
  adosse(k, boucleVolante(k, tremplinDeVol(k, sol, x + 4150, 150, 90), 0.34, 170));
  k.boost(sol, x + 2400);
  barreMontante(k, sol, x + 2600, 500, 160);
  k.etoilesSol(sol, x + 4300, 6);
  cheminDuPhare(k, sol, x + 4900, x + 10000);
  k.pnj('trottinette', sol, x + 5200, x + 5600);
  k.pigeon(sol, x + 6100);
  k.pigeon(sol, x + 6130);
  k.public(sol, x + 9400, x + 10200);
}
