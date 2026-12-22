/* San Francisco, au milieu de la descente : les rues en paliers. Le niveau le plus rapide : tout descend. Des
   voûtes en cascade, chacune plus bas que la précédente, une boucle volante au-dessus de la baie, et la piste
   qui file dessous avec ses barres en pente et ses bosses. */
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { type Constructeur } from './constructeur';
import { adosse } from './massifs';
import { boucleVolante, creux, tremplinDeVol, voute } from './voltige';

const bout = (t: Trace) => t.points[t.points.length - 1]!;

/** Voûtes en cascade au-dessus d'une longue descente en paliers. */
export function cascade(k: Constructeur, avant: Trace): Trace {
  const p = bout(avant);
  const t = new Tortue(p.x, p.y).droit(1500);
  for (let i = 0; i < 3; i++) t.pente(700, -190, 240).droit(350);
  t.droit(1100);
  const sol = k.ajoute(t, 'sol');
  k.relie(avant, sol);
  k.balise(sol, p.x + 80);
  // chaque vol vers un creux est plus long que le précédent : on descend avec la piste
  const v1 = voute(k, tremplinDeVol(k, sol, p.x + 1100, 190, 54), 0.32, 380, 36);
  const v2 = voute(k, creux(k, v1, 0.42, 320, 50), 0.3, 400, 40);
  voute(k, creux(k, v2, 0.5, 340, 48), 0.3, 460, 24);
  k.railSur(sol, p.x + 2550, 50, 460, 60);
  k.etoilesAuDessus(sol, p.x + 3600, 40, 8, 44);
  k.decor('platane', sol, p.x + 1700);
  k.decor('voiture', sol, p.x + 4500);
  return sol;
}

/** Au-dessus de la baie : boucle volante, puis les bosses et la grande descente. */
export function dessusDeLaBaie(k: Constructeur, avant: Trace): Trace {
  const p = bout(avant);
  const t = new Tortue(p.x, p.y).droit(2500).pente(900, -300, 260).droit(300);
  for (let i = 0; i < 3; i++) t.bosse(420, 80 + i * 10, 130);
  t.droit(900);
  const sol = k.ajoute(t, 'sol');
  k.relie(avant, sol);
  k.balise(sol, p.x + 60);
  adosse(k, boucleVolante(k, tremplinDeVol(k, sol, p.x + 600, 170, 90), 0.36, 210));
  k.railSur(sol, p.x + 1900, 50, 420, 0);
  k.etoilesAuDessus(sol, p.x + 1920, 90, 9, 44);
  k.etoilesSol(sol, p.x + 3800, 20, 60);
  k.decor('lampadaire', sol, p.x + 1500);
  k.decor('platane', sol, p.x + 2700);
  return sol;
}
