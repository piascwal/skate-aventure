/* Niveau 1, deuxième moitié : on prend de la hauteur.
   La tour des grues (ressorts en zigzag jusqu'aux toits), les toits des conteneurs (bonds au-dessus du
   vide, longue descente), puis le chantier naval (barres qui partent du sol, étage, second zigzag).
   Rater un ressort fait retomber sur le quai, qui continue dessous : on retrouve toujours le chemin. */
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { type Constructeur } from './constructeur';
import { type Bond, type Point, chaineRessorts, retombe } from './verticale';

const ZIGZAG = 20;
const BOND_AVANT = 45;
const ENVOL: Bond = { angle: 35, force: 950 };
/** les toits : au-dessus du dernier ressort du zigzag */
const AU_DESSUS_DU_ZIGZAG = 200;
/** on se pose un peu après le début de la plateforme d'arrivée */
const MARGE_ARRIVEE = 260;

const zigzag = (n: number): Bond[] =>
  Array.from({ length: n }, (_, i) => ({ angle: i % 2 ? -ZIGZAG : ZIGZAG }));

/** Tour de ressorts depuis le sol en x : renvoie où l'envol final retombe, `monte` plus haut que le dernier. */
export function tour(k: Constructeur, sol: Trace, x: number, etages: number, monte: number): Point {
  const depart = { x, y: k.yA(sol, x) };
  k.ressortEn(depart.x, depart.y, ZIGZAG);
  k.etoilesLigne(x - 200, depart.y - 26, 5, 34);
  const haut = chaineRessorts(k, depart, [...zigzag(etages), ENVOL]);
  return retombe(k, haut, ENVOL, haut.y - monte);
}

/** Bonds en avant au-dessus du vide, depuis un ressort posé au bout d'une plateforme. */
export function bondsAuDessusDuVide(k: Constructeur, t: Trace, n: number, chute: number): Point {
  const fin = t.points[t.points.length - 1]!;
  const depart = { x: fin.x - 40, y: k.yA(t, fin.x - 40) };
  const bonds = Array.from({ length: n }, () => ({ angle: BOND_AVANT, chute }));
  k.ressortEn(depart.x, depart.y, BOND_AVANT);
  const dernier = chaineRessorts(k, depart, bonds);
  return retombe(k, dernier, { angle: BOND_AVANT }, dernier.y + 40);
}

/** Longue descente qui rejoint le quai en xFin (le quai doit y être plat). */
export function descente(k: Constructeur, sol: Trace, depuis: Tortue, xFin: number): void {
  depuis.rejoint(xFin, k.yA(sol, xFin), Math.min(260, (xFin - depuis.position.x) / 4));
  const t = k.ajoute(depuis, 'plateforme');
  k.relie(t, sol, t.longueur, k.sA(sol, xFin));
  k.etoilesSur(t, t.longueur * 0.3, t.longueur * 0.9, 10);
}

/** Les toits des conteneurs : rail, bosse, bonds au-dessus du vide, puis descente vers le quai. */
function toits(k: Constructeur, sol: Trace, arrivee: Point, xFin: number): void {
  const toit = new Tortue(arrivee.x - MARGE_ARRIVEE, arrivee.y).droit(900).bosse(320, 50).droit(420);
  const t1 = k.ajoute(toit, 'plateforme');
  k.rail(arrivee.x + 200, arrivee.y - 46, 420, 0);
  k.etoilesLigne(arrivee.x + 220, arrivee.y - 96, 8, 44);
  const pose = bondsAuDessusDuVide(k, t1, 3, 380);
  const suite = new Tortue(pose.x - MARGE_ARRIVEE, pose.y).droit(700);
  k.rail(pose.x + 80, pose.y - 46, 360, 20);
  descente(k, sol, suite, xFin);
}

/** La tour des grues et les toits. Sous les toits, le quai a ses propres surprises. */
export function tourDesGrues(k: Constructeur, sol: Trace, x: number, xFin: number): void {
  const arrivee = tour(k, sol, x, 6, AU_DESSUS_DU_ZIGZAG);
  toits(k, sol, arrivee, xFin);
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
  const barre = k.rail(x, k.yA(sol, x), longueur, -montee);
  k.embranche(sol, barre, x);
  k.etoilesLigne(x + 40, k.yA(sol, x) - 50, Math.round(longueur / 50), 50, (montee * 50) / longueur);
}

/** Le chantier naval : barres montantes, étage de la cale sèche, second zigzag puis bonds vers la fin. */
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
  const pose = bondsAuDessusDuVide(k, etage, 2, 520);
  const tremplin = new Tortue(pose.x - MARGE_ARRIVEE, pose.y).droit(500);
  descente(k, sol, tremplin, xFin);
  k.pnj('roller', sol, x + 2600, x + 3000);
  k.etoilesSol(sol, x + 3100, 8);
  const arrivee = tour(k, sol, xFin + 500, 3, 120);
  const fin = new Tortue(arrivee.x - MARGE_ARRIVEE, arrivee.y).droit(800);
  k.rail(arrivee.x + 100, arrivee.y - 46, 380, 30);
  descente(k, sol, fin, xFin + 2600);
}
