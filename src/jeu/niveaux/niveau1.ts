/* Niveau 1 : le quai du port au coucher du soleil, sur deux étages façon jeu de vitesse.
   En bas, le quai : descente, looping, passants à renverser en boule, rails. En haut, la passerelle
   des docks : on y saute (rampe ou ressort), plus rapide et plus riche, mais un trou peut faire
   retomber sur le quai. Les deux chemins se rejoignent avant la demi-lune et l'arrivée devant le public. */
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { Constructeur } from './constructeur';
import { type Niveau } from './types';

/** hauteur de la passerelle au-dessus du quai */
const ETAGE = 230;

/** Le quai, d'un bout à l'autre du niveau. */
function quai(k: Constructeur): Trace {
  const t = new Tortue(-260, -200).droit(450).pente(420, -200, 120).droit(320).boucle(115).droit(500);
  t.pente(300, -70, 90).droit(160).pente(300, 70, 90).droit(1500).bosse(380, 60).droit(900);
  return k.ajoute(t, 'sol');
}

/** Départ : on apprend à pousser, la descente donne de la vitesse, le looping la récompense. */
function depart(k: Constructeur, sol: Trace): void {
  k.etoilesSol(sol, 300, 5);
  k.etoilesSol(sol, 900, 6);
  const s = k.sA(sol, 1200);
  k.etoilesSur(sol, s + 40, s + 720, 12);
  k.public(sol, -230, 170);
  k.balise(sol, 1500);
}

/** Le quai du bas, sous la passerelle : passants, cuvette, rail sur muret, ressort vers le haut. */
function basDuQuai(k: Constructeur, sol: Trace): void {
  k.pnj('trottinette', sol, 1700, 1900);
  k.etoilesSol(sol, 2050, 4);
  k.etoilesAuDessus(sol, 2130, 30, 5, 30);
  k.pnj('roller', sol, 2450, 2700);
  k.railSur(sol, 2850, 46, 380, 20);
  k.etoilesAuDessus(sol, 2870, 86, 9, 40);
  k.boost(sol, 3380);
  k.pigeon(sol, 3500);
  k.pigeon(sol, 3530);
  k.ressort(sol, 3640, 18);
  k.public(sol, 3300, 3620);
}

/** La passerelle des docks : rampe d'accès, rails, un trou, puis redescente sur le quai. */
function passerelle(k: Constructeur, sol: Trace): void {
  const x0 = 1560;
  const y0 = k.yA(sol, x0);
  const montee = new Tortue(x0, y0).pente(380, ETAGE, 120).droit(520).bosse(300, 50).droit(380);
  const haut = k.ajoute(montee, 'plateforme');
  const fin1 = montee.position;
  k.etoilesLigne(x0 + 120, y0 - 70, 4, 34, 40);
  k.etoilesAuDessus(haut, fin1.x - 900, 40, 8, 40);
  k.rail(fin1.x - 420, fin1.y - 44, 300, 0);
  k.etoilesLigne(fin1.x - 400, fin1.y - 90, 7, 40);
  // le trou : on saute (ou on tombe sur le quai)
  const x2 = fin1.x + 180;
  const suite = new Tortue(x2, fin1.y).droit(700).bosse(260, 40).droit(300).pente(420, -ETAGE, 120).droit(80);
  const haut2 = k.ajoute(suite, 'plateforme');
  k.etoilesArc(fin1.x - 20, fin1.y - 30, 6, 220, 90);
  k.rail(x2 + 180, fin1.y - 50, 360, 30);
  k.etoilesAuDessus(haut2, x2 + 760, 40, 6, 40);
  k.pnj('skateur', haut2, x2 + 80, x2 + 620);
}

function arrivee(k: Constructeur, sol: Trace): void {
  const fin = sol.points[sol.points.length - 1]!;
  const t = new Tortue(fin.x, fin.y).droit(200).demiLune(210, 280);
  const u = k.ajoute(t, 'sol');
  k.relie(sol, u);
  const lip = t.position;
  k.etoilesLigne(lip.x + 40, lip.y - 150, 4, 34);
  const final = new Tortue(lip.x, lip.y).droit(600).bosse(400, 70).droit(1100);
  const f = k.ajoute(final, 'sol');
  k.balise(sol, fin.x - 400);
  k.public(sol, fin.x - 800, fin.x - 20);
  k.tremplin(f, lip.x + 900, 70, 28);
  k.etoilesSaut(f, lip.x + 970, 5, 220, 70);
  k.public(f, lip.x + 1100, lip.x + 1680);
  k.arrivee(f, lip.x + 1500);
}

export function niveau1(): Niveau {
  const k = new Constructeur();
  const sol = quai(k);
  depart(k, sol);
  basDuQuai(k, sol);
  passerelle(k, sol);
  arrivee(k, sol);
  return k.niveau({
    numero: 1,
    nom: 'LE PORT',
    ambiance: 'couchant',
    lieu: 'port',
    depart: sol,
    tempsReference: 80,
    paliers: [5000, 11000, 19000],
  });
}
