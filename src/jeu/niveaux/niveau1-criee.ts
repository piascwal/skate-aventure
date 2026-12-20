/* Niveau 1, avant l'arrivée : la criée. Une approche rythmée (barres, bosse, funbox), puis les murs de la
   criée en escalier jusqu'aux toits (deux sauts nommés), une longue rampe, et un transfert sur le quarter.
   Sous les toits, le quai a ses propres modules : on ne s'ennuie pas en restant en bas. */
import { type Trace } from '../geometrie/trace';
import { type Constructeur } from './constructeur';
import { QUARTER, moduleSur } from './modules-illustres';
import { zone } from './niveau1-bas';
import { murApres, mursEnEscalier, rampeVersLeQuai } from './murs';

/** début du grand quai plat de la criée (après la descente) */
export const X_CRIEE = 45800;

function approche(k: Constructeur, sol: Trace): void {
  const x = 40700;
  k.balise(sol, x);
  zone(k, sol, x + 200, ['barre', 'tremplin'], '');
  k.boost(sol, x + 1500);
  k.etoilesSol(sol, x + 1700, 6);
  zone(k, sol, x + 2400, ['funbox', 'longue', 'barre'], 'LA FUNBOX DU MARCHÉ');
  k.pnj('roller', sol, x + 4100, x + 4400);
  k.pigeon(sol, x + 4600);
  k.pigeon(sol, x + 4630);
}

function toits(k: Constructeur, sol: Trace, x: number, xFin: number): void {
  const haut = mursEnEscalier(k, sol, x, [
    { montee: 220, largeur: 800 },
    { montee: 200, largeur: 1000 },
  ]);
  const d = haut.points[0]!;
  k.rail(d.x + 300, d.y - 46, 420, 0);
  k.etoilesLigne(d.x + 320, d.y - 96, 8, 44);
  const toit = murApres(k, sol, haut, {
    ecart: 220,
    chute: 40,
    largeur: 1300,
    nom: 'LE TOIT DE LA CRIÉE',
    points: 700,
  });
  const t = toit.points[0]!;
  k.rail(t.x + 350, t.y - 46, 460, 30);
  const cheminee = murApres(k, sol, toit, {
    ecart: 260,
    chute: 0,
    largeur: 900,
    nom: 'LA CHEMINÉE',
    points: 900,
  });
  const c = cheminee.points[0]!;
  k.rail(c.x + 250, c.y - 46, 380, 20);
  rampeVersLeQuai(k, sol, cheminee, xFin);
}

export function criee(k: Constructeur, sol: Trace): void {
  approche(k, sol);
  const x = X_CRIEE;
  k.balise(sol, x + 100);
  k.public(sol, x - 300, x + 300);
  toits(k, sol, x + 600, x + 7000);
  zone(
    k,
    sol,
    x + 1300,
    ['barre', 'funbox', 'tremplin', 'longue', 'muret', 'barre', 'tremplin'],
    'LA FUNBOX DE LA CRIÉE',
  );
  k.pnj('trottinette', sol, x + 3200, x + 3600);
  k.pnj('roller', sol, x + 5600, x + 6000);
  k.boost(sol, x + 6400);
  moduleSur(k, sol, QUARTER, x + 7500, 240);
  k.etoilesArc(x + 7660, k.yA(sol, x + 7660) - 260, 9, 700, 200);
  k.gaps.push({ nom: 'TRANSFERT DE LA CRIÉE', x0: x + 7660, x1: x + 7890, vers: sol.id, points: 900 });
  k.public(sol, x + 8200, x + 8900);
}
