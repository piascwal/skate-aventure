/* Niveau 6 : la station de neige, la finale du Grand Contest. Une longue descente : grande vitesse, boucles,
   trous, rails en pente, demi-lune, et un dernier grand saut avant l'arrivée. */
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { Constructeur } from './constructeur';
import { bordDuVide, cascade } from './niveau4-corniche';
import { lignesDeLaStation } from './station-lignes';
import { type Niveau } from './types';

const bout = (t: Trace) => t.points[t.points.length - 1]!;

function sommet(k: Constructeur): Trace {
  const t = new Tortue(-260, -1400).droit(400).pente(500, -260, 100).droit(300).pente(700, -300, 260);
  t.droit(400)
    .boucle(125)
    .droit(300)
    .bosse(360, 70)
    .bosse(360, 70)
    .droit(400)
    .pente(500, -200, 220)
    .droit(400);
  const sol = k.ajoute(t, 'sol');
  k.etoilesSol(sol, 500, 6);
  k.boost(sol, 1500);
  const s = k.sA(sol, 1950);
  k.etoilesSur(sol, s, s + 790, 14);
  k.etoilesSaut(sol, 2550, 4, 160, 50);
  k.etoilesSaut(sol, 2910, 4, 160, 50);
  k.tremplin(sol, bout(sol).x - 140, 120, 34);
  k.etoilesSaut(sol, bout(sol).x - 30, 7, 420, 150);
  k.balise(sol, bout(sol).x - 600);
  k.decor('sapin', sol, 200);
  k.decor('sapin', sol, 900, { profondeur: 0.6 });
  k.decor('rocher-neige', sol, 1300);
  k.decor('sapin', sol, 2300, { profondeur: 0.6 });
  k.decor('sapin', sol, 3400);
  k.decor('erable-neige', sol, 1700, { profondeur: 0.6 });
  k.decor('buisson-neige', sol, 2700);
  k.decor('flambeau', sol, 640);
  return sol;
}

function pistes(k: Constructeur, avant: Trace): Trace {
  const p = bout(avant);
  const x0 = p.x + 380;
  const t = new Tortue(x0, p.y + 60).droit(300).pente(1400, -420, 300).droit(500).bosse(400, 80).droit(400);
  const sol = k.ajoute(t, 'sol');
  k.railSur(sol, x0 + 420, 50, 900, 260);
  k.etoilesLigne(x0 + 450, k.yA(sol, x0 + 450) - 90, 10, 80);
  k.pnj('skateur', sol, x0 + 1900, x0 + 2200);
  k.ressort(sol, x0 + 2400);
  k.decor('sapin', sol, x0 + 200, { profondeur: 0.6 });
  k.decor('rocher-neige', sol, x0 + 1700);
  return sol;
}

function hauteurs(k: Constructeur, sol: Trace): void {
  const x = sol.points[0]!.x + 2400;
  const y = k.yA(sol, x) - 320;
  k.plateforme(x - 60, y, 420);
  k.etoilesLigne(x, y - 30, 9, 40);
  k.rail(x + 420, y + 10, 300, 60);
  k.etoilesLigne(x + 520, y - 90, 5, 40);
}

function finale(k: Constructeur, avant: Trace): void {
  const p = bout(avant);
  const { entree: u, lip } = k.demiLune(avant, 200, 170, 300);
  k.etoilesLigne(lip.x + 30, lip.y - 170, 5, 34);
  k.public(avant, p.x - 700, p.x - 20);
  k.decor('buvette', u, p.x + 160, { profondeur: 0.6 });
  const f = new Tortue(lip.x, lip.y).droit(500).pente(900, -360, 260).droit(200).boucle(130).droit(600);
  f.courbeVers(400, -18).droit(120);
  const sol = k.ajoute(f, 'sol');
  k.balise(sol, lip.x + 300);
  k.etoilesSol(sol, lip.x + 60, 8);
  const s = k.sA(sol, lip.x + 1700);
  k.etoilesSur(sol, s, s + 820, 14);
  k.boost(sol, lip.x + 1550);
  const fin = bout(sol);
  const arrivee = k.ajoute(new Tortue(fin.x + 700, fin.y + 120).droit(900), 'sol');
  k.etoilesSaut(sol, fin.x - 40, 9, 720, 240);
  k.arrivee(arrivee, fin.x + 1200);
  k.public(arrivee, fin.x + 760, fin.x + 1560);
  k.decor('portique-flat', arrivee, fin.x + 1200, { profondeur: 0.95 });
  k.decor('jury-break', arrivee, fin.x + 1380, { profondeur: 0.7 });
  k.decor('enceinte-34', arrivee, fin.x + 1500);
  k.decor('sapin', arrivee, fin.x + 1450);
  k.decor('sapin', sol, lip.x + 1000, { profondeur: 0.6 });
}

export function niveau4(): Niveau {
  const k = new Constructeur();
  const sol = sommet(k);
  const piste = pistes(k, sol);
  hauteurs(k, piste);
  finale(k, bordDuVide(k, cascade(k, piste)));
  lignesDeLaStation(k);
  return k.niveau({
    numero: 6,
    nom: 'LA STATION',
    ambiance: 'neige',
    depart: sol,
    deck: true,
    tempsReference: 120,
    paliers: [15000, 32000, 53000],
  });
}
