/* Le FISE, entre le street course et le bowl final : le module géant de la finale. Une boucle volante qui
   enchaîne sur une voûte, un creux et une autre voûte (les deux genres de voltige à la suite), ou la ligne
   de street dessous : escalier de barres, pyramides, transferts. */
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { type Constructeur } from './constructeur';
import { boucleVolante, creux, palier, tremplinDeVol, voute } from './voltige';

const bout = (t: Trace) => t.points[t.points.length - 1]!;

/** Pyramides et barres sous les pistes suspendues. */
function ligneDeStreet(k: Constructeur, sol: Trace, x: number): void {
  for (let i = 0; i < 4; i++) {
    const xi = x + i * 620;
    const r = k.railSur(sol, xi, 44 + (i % 2) * 14, 320, i % 2 ? 0 : 18);
    if (i % 2) r.habillage = 'muret';
    k.etoilesAuDessus(sol, xi + 20, 90, 7, 42);
  }
  k.tremplin(sol, x + 2700, 90, 30);
  k.etoilesSaut(sol, x + 2790, 6, 340, 120);
}

export function moduleGeant(k: Constructeur, avant: Trace): Trace {
  const p = bout(avant);
  const t = new Tortue(p.x, p.y).droit(6600);
  for (let i = 0; i < 2; i++) t.bosse(460, 100, 130).droit(260);
  const sol = k.ajoute(t, 'sol');
  k.relie(avant, sol);
  k.balise(sol, p.x + 80);
  boucleVolante(k, tremplinDeVol(k, sol, p.x + 650, 170, 90), 0.36, 210);
  const x = p.x + 2150;
  const v1 = voute(k, tremplinDeVol(k, sol, x, 200, 58), 0.34, 400, 34);
  const v2 = voute(k, creux(k, v1, 0.32, 300, 54), 0.34, 520, 12);
  const deck = palier(k, v2, 0.5, 1300);
  const d = deck.points[0]!;
  k.rail(d.x + 640, d.y - 46, 420, 0);
  k.etoilesLigne(d.x + 660, d.y - 90, 8, 44);
  ligneDeStreet(k, sol, x + 700);
  k.public(sol, p.x + 300, bout(sol).x - 100);
  k.jury(sol, p.x + 1700);
  return sol;
}
