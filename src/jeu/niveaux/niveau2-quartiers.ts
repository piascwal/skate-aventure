/* Niveau 2, seconde moitié : les immeubles (murs gravis de ressort en ressort, toits reliés par des sauts
   nommés, la rue continue dessous), puis la place du marché, la demi-lune et l'arrivée. */
import { LONGUEUR_BOUQUET, bouquetDeLaVille } from './bouquets';
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { type Constructeur } from './constructeur';
import { murApres, mursEnEscalier, rampeVersLeQuai } from './murs';
import { rue } from './niveau2-rue';

/** longueur roulable après l'arche (on ne peut plus tomber) */
const FIN_DE_COURSE = 4000;

function toits(k: Constructeur, sol: Trace, x: number): void {
  const haut = mursEnEscalier(k, sol, x, [
    { montee: 200, largeur: 900 },
    { montee: 220, largeur: 1100 },
  ]);
  const d = haut.points[0]!;
  k.rail(d.x + 320, d.y - 46, 420, 0);
  k.etoilesLigne(d.x + 340, d.y - 96, 8, 44);
  const terrasse = murApres(k, sol, haut, {
    ecart: 240,
    chute: 30,
    largeur: 1400,
    nom: 'LA TERRASSE',
    points: 700,
  });
  const t = terrasse.points[0]!;
  k.rail(t.x + 300, t.y - 46, 480, 10);
  k.pnj('skateur', terrasse, t.x + 900, t.x + 1300);
  const toit = murApres(k, sol, terrasse, {
    ecart: 280,
    chute: -10,
    largeur: 1000,
    nom: 'LE SAUT DE L’IMMEUBLE',
    points: 1000,
  });
  const c = toit.points[0]!;
  k.rail(c.x + 260, c.y - 46, 400, 0);
  k.pigeon(toit, c.x + 800);
  rampeVersLeQuai(k, sol, toit, x + 7900);
}

export function immeubles(k: Constructeur, sol: Trace, x: number): void {
  k.balise(sol, x + 100);
  k.public(sol, x - 400, x + 200);
  toits(k, sol, x + 500);
  rue(
    k,
    sol,
    x + 1200,
    ['bac', 'barre', 'banc', 'kicker', 'barriere', 'longue', 'quarter'],
    'LE TRANSFERT DES IMMEUBLES',
  );
  k.pnj('roller', sol, x + 1800, x + 2100);
  k.pnj('trottinette', sol, x + 4300, x + 4700);
  rue(k, sol, x + 8100, ['main']);
  k.pigeon(sol, x + 9500);
  k.pigeon(sol, x + 9530);
  k.boost(sol, x + 9700);
  k.etoilesSol(sol, x + 9900, 6);
}

/** La place du marché : rue rythmée, puis la demi-lune et l'arrivée devant le public. */
export function place(k: Constructeur, sol: Trace, x: number): void {
  k.balise(sol, x + 100);
  k.public(sol, x + 200, x + 900);
  const fin = rue(
    k,
    sol,
    x + 1100,
    ['kicker', 'banc', 'barre', 'barriere', 'bac', 'longue', 'quarter'],
    'LE TRANSFERT DU MARCHÉ',
  );
  k.pnj('skateur', sol, x + 2000, x + 2400);
  k.pnj('roller', sol, x + 3500, x + 3800);
  k.boost(sol, fin - 200);
  bouquetDeLaVille(k, sol, sol.points[sol.points.length - 1]!.x - LONGUEUR_BOUQUET - 200);
  arrivee(k, sol);
}

function arrivee(k: Constructeur, sol: Trace): void {
  const fin = sol.points[sol.points.length - 1]!;
  const { lip } = k.demiLune(sol, 200, 150, 280);
  k.etoilesLigne(lip.x + 40, lip.y - 150, 4, 34);
  const final = new Tortue(lip.x, lip.y)
    .droit(600)
    .bosse(400, 70)
    .droit(FIN_DE_COURSE)
    .courbeVers(260, -90)
    .droit(500);
  const f = k.ajoute(final, 'sol');
  k.public(sol, fin.x - 800, fin.x - 20);
  k.tremplin(f, lip.x + 900, 70, 28);
  k.etoilesSaut(f, lip.x + 970, 5, 220, 70);
  k.public(f, lip.x + 1100, lip.x + 1680);
  k.arrivee(f, lip.x + 1500);
}
