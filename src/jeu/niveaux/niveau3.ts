/* Niveau 5 : le skatepark, de nuit, pour les qualifs du Grand Contest. Du public tout du long, sous
   les projecteurs : quarter pipes, funbox, rails à slider, bowl, grande boucle et demi-lune finale. */
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { Constructeur } from './constructeur';
import { grandeVoute, tour } from './niveau3-tour';
import { lignesDuSkatepark } from './skatepark-lignes';
import { type Niveau } from './types';

const bout = (t: Trace) => t.points[t.points.length - 1]!;

function entree(k: Constructeur): Trace {
  const t = new Tortue(-260, -220).droit(420).pente(320, -220, 90).droit(600);
  t.bosse(360, 70).droit(300).bosse(360, 90).droit(700).pente(500, -120, 160).droit(800);
  const sol = k.ajoute(t, 'sol');
  k.etoilesSol(sol, 480, 6);
  k.etoilesSaut(sol, 1090, 5, 240, 70);
  k.etoilesSaut(sol, 1750, 5, 260, 90);
  k.tremplin(sol, 2300, 80, 30);
  k.etoilesSaut(sol, 2380, 6, 280, 100);
  k.railSur(sol, 2900, 46, 380, 0);
  k.etoilesAuDessus(sol, 2920, 86, 9, 40);
  k.balise(sol, 2600);
  k.public(sol, 300, 1500);
  k.public(sol, 2200, 3500);
  k.decor('portique-flat', sol, 260, { profondeur: 0.95 });
  k.decor('enceinte-rose', sol, 1580, { profondeur: 0.7 });
  k.decor('stand-bmx', sol, 1900, { profondeur: 0.6 });
  k.decor('caisse', sol, 2150);
  k.decor('baril', sol, 2180);
  return sol;
}

function funbox(k: Constructeur, avant: Trace): Trace {
  const p = bout(avant);
  const x0 = p.x;
  const t = new Tortue(x0, p.y).droit(300).pente(260, 90, 80).droit(420).pente(260, -90, 80).droit(500);
  t.boucle(125).droit(700).bosse(420, 80).droit(600);
  const sol = k.ajoute(t, 'sol');
  k.relie(avant, sol);
  k.railSur(sol, x0 + 600, 36, 340, 0);
  k.etoilesAuDessus(sol, x0 + 610, 76, 8, 40);
  k.etoilesSol(sol, x0 + 1300, 5);
  k.boost(sol, x0 + 1400);
  const s = k.sA(sol, x0 + 1560);
  k.etoilesSur(sol, s, s + 790, 14);
  k.ressort(sol, x0 + 2500);
  k.plateformeSur(sol, x0 + 2420, 300, 460);
  k.etoilesAuDessus(sol, x0 + 2450, 330, 11, 38);
  k.pnj('roller', sol, x0 + 2750, x0 + 3000);
  k.public(sol, x0 + 1200, x0 + 2300);
  k.public(sol, x0 + 2700, x0 + 3300);
  k.decor('food-glace', sol, x0 + 1100, { profondeur: 0.6 });
  k.decor('enceinte-34', sol, x0 + 2350);
  return sol;
}

function bowlEtFin(k: Constructeur, avant: Trace): void {
  const p = bout(avant);
  const { lip } = k.demiLune(avant, 200, 150, 300);
  k.etoilesLigne(lip.x - 4, lip.y - 80, 1);
  k.etoilesLigne(lip.x + 40, lip.y - 160, 4, 34);
  k.public(avant, p.x - 900, p.x - 20);
  const f = new Tortue(lip.x, lip.y).droit(400).pente(700, 220, 220).droit(400).bosse(420, 90).droit(300);
  f.pente(500, -240, 200).droit(1100);
  const sol = k.ajoute(f, 'sol');
  k.balise(sol, lip.x + 200);
  k.etoilesSol(sol, lip.x + 60, 6);
  k.railSur(sol, lip.x + 1450, 50, 380, 30);
  k.etoilesAuDessus(sol, lip.x + 1470, 90, 9, 40);
  k.tremplin(sol, lip.x + 2500, 90, 32);
  k.etoilesSaut(sol, lip.x + 2580, 7, 380, 130);
  k.public(sol, lip.x + 2400, lip.x + 3700);
  k.decor('jury-break', sol, lip.x + 3200, { profondeur: 0.7 });
  k.decor('table-famille', sol, lip.x + 900, { profondeur: 0.6 });
  k.decor('portique-flat', sol, lip.x + 3450, { profondeur: 0.95 });
  k.arrivee(sol, lip.x + 3450);
}

export function niveau3(): Niveau {
  const k = new Constructeur();
  const sol = entree(k);
  bowlEtFin(k, grandeVoute(k, tour(k, funbox(k, sol))));
  lignesDuSkatepark(k);
  return k.niveau({
    numero: 5,
    nom: 'LE SKATEPARK',
    ambiance: 'nuit',
    depart: sol,
    deck: true,
    tempsReference: 115,
    paliers: [14000, 30000, 50000],
  });
}
