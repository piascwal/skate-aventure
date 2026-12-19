/* Niveau 2 : le centre-ville au coucher du soleil. Double boucle, trous à sauter, rails en série,
   toits à enchaîner après un ressort, demi-lune, et quelques passants. */
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { Constructeur } from './constructeur';
import { type Niveau } from './types';

const bout = (t: Trace) => t.points[t.points.length - 1]!;

function depart(k: Constructeur): Trace {
  const t = new Tortue(-260, -160).droit(400).pente(300, -160, 90).droit(500);
  t.boucle(120).droit(160).boucle(120).droit(500).pente(600, -200, 200).droit(500);
  const sol = k.ajoute(t, 'sol');
  k.etoilesSol(sol, 560, 8);
  k.boost(sol, 700);
  const s = k.sA(sol, 1000);
  k.etoilesSur(sol, s, s + 1600, 22);
  k.tremplin(sol, bout(sol).x - 130, 110, 32);
  k.etoilesSaut(sol, bout(sol).x - 40, 6, 340, 110);
  k.balise(sol, bout(sol).x - 500);
  k.decor('lampadaire', sol, 300);
  k.decor('platane', sol, 1500, { profondeur: 0.6 });
  k.decor('voiture', sol, 2500, { profondeur: 0.6 });
  return sol;
}

function rails(k: Constructeur, avant: Trace): Trace {
  const p = bout(avant);
  const t = new Tortue(p.x + 300, p.y + 30).droit(1400).bosse(300, 50).droit(900);
  const sol = k.ajoute(t, 'sol');
  const x0 = p.x + 300;
  k.railSur(sol, x0 + 300, 46, 300, 0);
  k.railSur(sol, x0 + 700, 70, 320, 30);
  k.etoilesAuDessus(sol, x0 + 320, 86, 7, 40);
  k.etoilesAuDessus(sol, x0 + 720, 110, 7, 40);
  k.pnj('roller', sol, x0 + 1150, x0 + 1400);
  k.ressort(sol, x0 + 2050);
  k.decor('poubelle', sol, x0 + 200);
  k.decor('barriere', sol, x0 + 1100);
  k.decor('van', sol, x0 + 1800, { profondeur: 0.6 });
  k.decor('panneau-toto-pizz', sol, x0 + 600, { profondeur: 0.6 });
  k.decor('cloture', sol, x0 + 1600, { variante: 1 });
  k.public(sol, x0 + 150, x0 + 1000);
  return sol;
}

function toits(k: Constructeur, sol: Trace): void {
  const depart = sol.points[0]!.x + 2050;
  const y = k.yA(sol, depart) - 300;
  [0, 520, 1040].forEach((dx, i) => {
    const toit = k.plateforme(depart + dx - 40, y - i * 40, 380);
    k.etoilesLigne(depart + dx, y - i * 40 - 30, 8, 40);
    if (i === 1) k.pigeon(toit, depart + dx + 300);
  });
}

function demiLuneEtFin(k: Constructeur, avant: Trace): void {
  const p = bout(avant);
  const t = new Tortue(p.x, p.y).droit(300).demiLune(160, 280);
  const u = k.ajoute(t, 'sol');
  k.relie(avant, u);
  const lip = t.position;
  k.etoilesLigne(lip.x + 30, lip.y - 160, 4, 34);
  const f = new Tortue(lip.x, lip.y).droit(400).pente(800, 260, 220).droit(300).bosse(300, 60);
  f.droit(200).pente(500, -280, 200).droit(1100);
  const sol = k.ajoute(f, 'sol');
  k.balise(sol, lip.x + 200);
  k.etoilesSol(sol, lip.x + 60, 8);
  k.railSur(sol, lip.x + 1500, 40, 360, 0);
  k.etoilesAuDessus(sol, lip.x + 1520, 76, 8, 42);
  k.tremplin(sol, lip.x + 2400, 90, 34);
  k.etoilesSaut(sol, lip.x + 2480, 7, 380, 140);
  k.pnj('skateur', sol, lip.x + 2950, lip.x + 3150);
  k.decor('stand-skate', sol, lip.x + 900, { profondeur: 0.6 });
  k.decor('table-skate', sol, lip.x + 3300);
  k.arrivee(sol, lip.x + 3450);
  k.public(sol, lip.x + 2900, lip.x + 3800);
  k.decor('portique-flat', sol, lip.x + 3450, { profondeur: 0.95 });
  k.decor('enceinte-rose', sol, lip.x + 3600);
  k.decor('arbre', sol, lip.x + 1200, { profondeur: 0.6 });
}

export function niveau2(): Niveau {
  const k = new Constructeur();
  const sol = depart(k);
  const ville = rails(k, sol);
  toits(k, ville);
  demiLuneEtFin(k, ville);
  return k.niveau({
    numero: 2,
    nom: 'CENTRE-VILLE',
    ambiance: 'couchant',
    depart: sol,
    tempsReference: 110,
    paliers: [6000, 13000, 22000],
  });
}
