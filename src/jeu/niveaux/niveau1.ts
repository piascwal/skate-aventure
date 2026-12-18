/* Niveau 1 : le quai du port, en plein jour. Facile : on apprend à pousser, sauter, enchaîner un
   premier tremplin, une boucle, un rail et la demi-lune. */
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { Constructeur } from './constructeur';
import { type Niveau } from './types';

function premierePartie(k: Constructeur): Trace {
  const t = new Tortue(-260, -140).droit(400).pente(260, -140, 90).droit(900).bosse(420, 60).droit(700);
  t.pente(500, -160, 160).droit(500).boucle(115).droit(700).bosse(500, 90).droit(400);
  const sol = k.ajoute(t, 'sol');
  k.etoilesSol(sol, 330, 6);
  k.etoilesSol(sol, 1000, 5);
  k.tremplin(sol, 1900, 80, 30);
  k.etoilesSaut(sol, 2000, 6, 260, 90);
  k.boost(sol, 2950);
  const s = k.sA(sol, 3300);
  k.etoilesSur(sol, s + 60, s + 700, 12);
  k.railSur(sol, 3800, 48, 340, 24);
  k.etoilesAuDessus(sol, 3820, 80, 8, 40);
  k.balise(sol, 3650);
  k.pigeon(sol, 1350);
  k.pigeon(sol, 1385);
  k.decor('lampadaire', sol, 600);
  k.decor('palmier', sol, 1200, { profondeur: 0.6, variante: 1 });
  k.decor('barriere', sol, 1650);
  k.decor('palmier', sol, 2500, { profondeur: 0.6 });
  k.decor('poubelle', sol, 3700);
  k.decor('van', sol, 4300, { profondeur: 0.6 });
  k.decor('caisse', sol, 2200);
  k.decor('baril', sol, 2232);
  k.decor('panneau-radio', sol, 2700, { profondeur: 0.6 });
  k.decor('stand-trottinette', sol, 3500, { profondeur: 0.6 });
  return sol;
}

function demiLune(k: Constructeur, avant: Trace): { x: number; y: number } {
  const fin = avant.points[avant.points.length - 1]!;
  const t = new Tortue(fin.x, fin.y).droit(200).demiLune(200, 260);
  const u = k.ajoute(t, 'sol');
  k.relie(avant, u);
  const lip = t.position;
  k.etoilesLigne(lip.x - 4, lip.y - 70, 1);
  k.etoilesLigne(lip.x + 40, lip.y - 150, 4, 34);
  k.decor('halfpipe', u, fin.x + 60, { profondeur: 0.4, echelle: 1.3 });
  k.public(avant, fin.x - 700, fin.x - 20);
  return lip;
}

function finDeNiveau(k: Constructeur, lip: { x: number; y: number }): void {
  const x0 = lip.x;
  const t = new Tortue(x0, lip.y).droit(500).pente(700, 200, 200).droit(300);
  t.pente(600, -340, 200).droit(500).bosse(400, 70).droit(900);
  const sol = k.ajoute(t, 'sol');
  k.balise(sol, x0 + 300);
  k.etoilesSol(sol, x0 + 60, 6);
  k.ressort(sol, x0 + 1260);
  k.plateformeSur(sol, x0 + 1200, 280, 420);
  k.etoilesAuDessus(sol, x0 + 1230, 310, 10, 36);
  k.etoilesSaut(sol, x0 + 1650, 7, 360, 60);
  k.tremplin(sol, x0 + 2350, 70, 28);
  k.etoilesSaut(sol, x0 + 2420, 5, 220, 70);
  k.pnj('trottinette', sol, x0 + 2700, x0 + 2950);
  k.decor('stand-skate', sol, x0 + 700, { profondeur: 0.6 });
  k.decor('table-skate', sol, x0 + 3050);
  k.decor('lampadaire', sol, x0 + 3150);
  k.arrivee(sol, x0 + 3300);
  k.public(sol, x0 + 2800, x0 + 3700);
  k.decor('buvette', sol, x0 + 1700, { profondeur: 0.6 });
  k.decor('enceinte-34', sol, x0 + 3420);
  k.decor('portique-flat', sol, x0 + 3300, { profondeur: 0.95 });
}

export function niveau1(): Niveau {
  const k = new Constructeur();
  const sol = premierePartie(k);
  finDeNiveau(k, demiLune(k, sol));
  return k.niveau({
    numero: 1,
    nom: 'LE PORT',
    ambiance: 'jour',
    depart: sol,
    tempsReference: 90,
    paliers: [4000, 9000, 16000],
  });
}
